#!/usr/bin/env node
/**
 * The Thirsty Crow (प्यासा कौआ), told in a dry village yard on a hot day.
 *
 *   node tools/build/storycrow.js    rewrites app/stages/dhoopyard.json
 *                                    and app/lessons/eng-lkg-story-thirsty-crow.json
 *
 * THE STORY PATTERN (first used here; copy it for the next stories):
 *
 *   1. Step 1 greets ("Hello kids! Let us hear a story…") under the story's
 *      title in solid letters, with its Hindi on a card, and the hero already
 *      in the place, alive (the crow sits on a dead tree, looking about).
 *   2. Then ONE BEAT OF THE STORY PER STEP: two or three short sentences a
 *      four-year-old can follow. Over the scene hangs the beat's KEY WORD in
 *      solid letters (HOT, THIRSTY, POT …) with its Hindi on a card under it,
 *      and the scene ACTS the beat while the voice tells it: the crow really
 *      flies about looking for water, really lands on the pot, really drops
 *      the pebbles in, and the water really comes up.
 *   3. The last step is the MORAL, said simply, with the story's end in view.
 *
 *   The things that move are written here as a score, in seconds from the
 *   start of their step: the crow's flight and hops (`perform`, read by
 *   app/src/behaviours/perform.js), the pebble in its beak on the same beat,
 *   and the pot's water rising at each plop (app/src/builders/storycrow.js).
 *   One object per step for anything that does something different on that
 *   step (crow1 … crow11), because a part replays from its first second each
 *   time its step comes round. If a recorded line runs slower or faster,
 *   move the beat, not the words; `npm run content:timing` lengthens a step
 *   to its clip.
 *
 *   Languages: the story is told in each language (English and Hindi here,
 *   Marathi and Odia from raw/translations/, keyed by the English line).
 *
 * The place (`dhoopyard`) is the dusty edge of a village in May: sun-baked
 * cracked mud, a dead tree, a hand pump that gives no water, an empty bucket,
 * mud and thatch houses, and bare brown hills: no green anywhere. The pot
 * stands a step in front of the child, big and wide-mouthed, so they look
 * down into it and see how low the water is, and see it come up.
 *
 * The sheet asked for: LKG English "Story: The Thirsty Crow", LKG Hindi
 * "कहानी: प्यासा कौआ", UKG Hindi "कहानी: प्यासा कौआ (Story)".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-thirsty-crow';
const STAGE = 'dhoopyard';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const TINY = 0.0001;
const DEG = Math.PI / 180;

/* ------------------------------------------------------- the place -- */

/** The dead tree the crow sits in: the birds lesson's old bough (bird-plan.js), moved to the left. */
const TREE_SHIFT = -0.6;
const LIMBS = [
  [[-2.95, -0.15, -4.35, 0.24], [-2.8, 0.45, -4.3, 0.17], [-2.6, 1.05, -4.2, 0.15], [-2.5, 1.75, -4.25, 0.11], [-2.75, 2.35, -4.4, 0.075], [-2.7, 2.75, -4.5, 0.05]],
  [[-2.62, 0.95, -4.2, 0.12], [-2.0, 1.2, -3.85, 0.095], [-1.3, 1.31, -3.5, 0.08], [-0.6, 1.27, -3.3, 0.07], [0, 1.26, -3.2, 0.062], [0.5, 1.33, -3.2, 0.045], [0.85, 1.5, -3.3, 0.018]],
  [[-1.3, 1.31, -3.5, 0.05], [-1.16, 1.55, -3.62, 0.033], [-1.22, 1.82, -3.72, 0.012]],
  [[-2.5, 1.7, -4.25, 0.07], [-2.05, 2.05, -4.5, 0.045], [-1.85, 2.5, -4.6, 0.018]],
  [[-2.6, 1.0, -4.2, 0.08], [-3.3, 1.5, -4.0, 0.055], [-3.75, 2.2, -4.1, 0.02]],
  [[-0.6, 1.27, -3.3, 0.035], [-0.5, 1.1, -3.42, 0.022], [-0.28, 0.98, -3.5, 0.009]],
].map((limb) => limb.map(([x, y, z, r]) => [round(x + TREE_SHIFT), y, z, r]));
const limbs = LIMBS.map((limb) => limb.map((p) => p.join(' ')).join(',')).join('|');
/** Where the crow sits on the long limb: the top of the bark at its third point. */
const BOUGH = [round(-0.6 + TREE_SHIFT), 1.31, -3.3];

/**
 * The pot, a step in front of the child and a little left; the heap of pebbles on its right.
 * It is drawn BIG (a storage matka, not a drinking pot) and the pebbles with it: the whole
 * story happens in it, and at its first size it was a small thing at the bottom of the picture.
 * `top` is the rim's height as it stands, grown.
 */
const GROWN = 1.4;
const POT = { x: -0.22, z: -1.0, top: round(0.46 * GROWN) };
const HEAP = { x: 0.72, z: -1.02 };
const STONE = 0.1;

/** The hand pump that gives no water, and its empty bucket. */
const PUMP = { x: 2.6, z: -3.9 };

const props = [
  // The dead tree.
  { build: 'oldbough', params: { limbs, tint: '#d9c8b0', seed: 9 }, position: '0 0 0', contact: false,
    _comment: 'Bare and grey: nothing green in a dry May. The crow sits on its long limb (BOUGH).' },

  // The dry pump and its bucket on the right.
  { model: need('realhandpump'), position: at(PUMP.x, 0, PUMP.z), rotation: '0 -35 0', contact: false },
  { model: need('realbucket'), position: at(PUMP.x - 0.45, 0, PUMP.z + 0.35), rotation: '0 20 0', contact: false },
  { model: need('realclaypot'), position: at(PUMP.x + 0.55, 0, PUMP.z + 0.1), rotation: '0 40 0', contact: false },

  // A rope cot left out in the sun behind the child, on the right.
  { model: need('realcharpai'), position: '2.4 0 1.6', rotation: '0 -20 0', contact: false },

  // The village: mud and thatch houses on the left, right and behind, their backs to the fields ahead.
  { model: need('realthatchhouse'), position: '-8.5 0 -9', rotation: '0 35 0', contact: false },
  { model: need('realmudhouse'), position: '-11.5 0 0.5', rotation: '0 90 0', contact: false },
  { model: need('realmudhouse'), position: '-8 0 10.5', rotation: '0 160 0', contact: false },
  { model: need('realoldhouse'), position: '3 0 13', rotation: '0 180 0', contact: false },
  { model: need('realthatchhouse'), position: '11 0 6', rotation: '0 -120 0', contact: false },
  { model: need('realmudhouse'), position: '12 0 -5', rotation: '0 -80 0', contact: false },
  { model: need('realmudwall'), position: '-12 0 -6', rotation: '0 80 0', contact: false },
  { model: need('realmudwall'), position: '13 0 1.5', rotation: '0 95 0', contact: false },
  { model: need('realmudwall'), position: '-3 0 12', rotation: '0 175 0', contact: false },

  // Bare brown hills all round, hazed by the heat.
  { build: 'hills', params: { radius: 120, count: 18, height: 18, width: 40, color: '#9b7a55', haze: '#e6d7bd', seed: 4 },
    position: '0 0 0', castShadow: false, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The dusty edge of a village in the hot dry season, for the story of the thirsty crow. Sun-baked cracked mud underfoot, a dead grey tree on the left, a hand pump with an empty bucket on the right, ' +
    'mud and thatch houses on the left, right and behind, and bare brown hills all round: no green anywhere (Manas, 16 December 2026). WRITTEN BY tools/build/storycrow.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.55, turn: 0, _comment: 'A clear bright sky: the sun, not the sky, lights the place, so the shadows are dark.' },
  ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 34 },
  sun: {
    position: '-9 13 6', color: '#fff0d2', intensity: 2.6,
    _comment: 'High and hard, from the child\'s left and a little behind: the pot, the crow and the pump all throw short dark shadows to the right.',
  },
  light: { sky: '#e4ecf2', ground: '#c9a77e', intensity: 0.3 },
  fog: { color: '#e9dcc4', near: 40, far: 150 },
  shadows: true,
  shadow: { extent: 12, mapSize: 3072, centre: '0 0 -2.5', contactLift: 0.02, _comment: 'Tight round the pot, the heap and the tree, so their shadows are sharp.' },
  start: {
    position: '0 1.1 1.8', facing: 0,
    _comment: 'Where the TEACHER\'s screen looks from (a headset child stands at the middle of the yard, a step from the pot, and looks down into it). ' +
      'A flat screen cannot look down: from one step away the pot, the pebbles and the crow on the rim were all under the teacher\'s bar. From a step and a half further back, at a child\'s eye height, they are in the picture and big.',
  },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where a beat's word hangs: up behind the pot and right of the tree, above the crow's flights, near enough to read from the teacher's screen too. */
const WHERE = {
  word: { x: 0.75, y: 2.3, z: -2.7, most: 0.45, widest: 2.5 },
  hindi: { y: 1.82, height: 0.3 },
};

/** The crow: nearly twice life, so it reads on the tree and on the rim of the big pot. */
const CROW = {
  k: 1.8,
  moves: {
    fly: { clip: 'root|TakeOff', from: 7.44, to: 8.31, speed: 1.7 },
    flare: { clip: 'root|TakeOff', from: 10.05, to: 10.4, speed: 0.8, once: true },
    look: { clip: 'root|TakeOff', from: 0.2, to: 4.2, speed: 0.9 },
    caw: { clip: 'root|TakeOff', from: 4.55, to: 6.1, speed: 0.95, once: true },
  },
  /** Where its beak is, from its feet, at this size: forward and up. */
  beak: { fwd: 0.24, up: 0.156 },
};

/** Where the crow sits on the pot: on the right of the rim, facing in. And where it stands at the heap. */
const RIM = [round(POT.x + 0.215 * GROWN), round(POT.top + 0.005), POT.z];
const ATHEAP = [round(HEAP.x - 0.2), 0, HEAP.z];

/** How far below the rim the water is at first, and how much each pebble lifts it. Six pebbles bring it near the top. */
const WATER = { low: 0.32, rise: 0.045 };
// (Those two are in the pot's own metres, before it is grown; the level is where the water stands in the yard.)
const levelAfter = (n) => round(POT.top - (WATER.low - n * WATER.rise) * GROWN);

const BEATS = {
  hello: {
    key: 'Title', word: 'THIRSTY CROW', hindi: 'प्यासा कौआ', ink: '#1f2a44',
    say: { en: 'Hello kids! Let us hear a story. It is called The Thirsty Crow.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है प्यासा कौआ।' },
  },
  hot: {
    key: 'Hot', word: 'HOT', hindi: 'गर्मी', ink: '#d6332b',
    say: { en: 'It was a hot summer day. The sun was very hot, and the ground was dry.', hi: 'गर्मी का दिन था। सूरज बहुत तेज़ था, और ज़मीन सूखी थी।' },
  },
  thirsty: {
    key: 'Thirsty', word: 'THIRSTY', hindi: 'प्यासा', ink: '#b4531c',
    say: { en: 'A crow was very thirsty. He flew here and there, looking for water.', hi: 'एक कौआ बहुत प्यासा था। वह पानी ढूँढ़ते हुए इधर-उधर उड़ा।' },
  },
  pot: {
    key: 'Pot', word: 'POT', hindi: 'घड़ा', ink: '#a0461f',
    say: { en: 'At last, he saw a pot of water. He flew down and sat on the pot.', hi: 'आख़िर में उसे पानी का एक घड़ा दिखा। वह उड़कर घड़े पर बैठ गया।' },
  },
  low: {
    key: 'Water', word: 'WATER', hindi: 'पानी', ink: '#1c5fc0',
    say: { en: 'But the water was low, at the bottom of the pot. His beak could not reach it.', hi: 'पर पानी बहुत नीचे, घड़े की तली में था। उसकी चोंच पानी तक नहीं पहुँची।' },
  },
  think: {
    key: 'Pebbles', word: 'PEBBLES', hindi: 'कंकड़', ink: '#5d6470',
    say: { en: 'The crow did not give up. He thought and thought. Then he saw some pebbles.', hi: 'कौए ने हार नहीं मानी। उसने सोचा और सोचा। फिर उसे कुछ कंकड़ दिखे।' },
  },
  drop: {
    key: 'OneByOne', word: 'ONE BY ONE', hindi: 'एक-एक करके', ink: '#7b2fb5',
    say: { en: 'He picked up a pebble and dropped it into the pot. Plop! Then another, and another.', hi: 'उसने एक कंकड़ उठाया और घड़े में डाल दिया। छपाक! फिर एक और, और एक और।' },
  },
  up: {
    key: 'Up', word: 'UP', hindi: 'ऊपर', ink: '#00756b',
    say: { en: 'Plop, plop, plop! Slowly, the water came up, up, up!', hi: 'छपाक, छपाक, छपाक! धीरे-धीरे पानी ऊपर, ऊपर, ऊपर आ गया!' },
  },
  drink: {
    key: 'Drink', word: 'DRINK', hindi: 'पीना', ink: '#1c5fc0',
    say: { en: 'Now the water was at the top. The crow drank the cool water.', hi: 'अब पानी ऊपर आ गया था। कौए ने ठंडा पानी पिया।' },
  },
  happy: {
    key: 'Happy', word: 'HAPPY', hindi: 'खुश', ink: '#2f8f3a',
    say: { en: 'The crow was happy. Caw, caw! He flew away.', hi: 'कौआ खुश हो गया। काँव, काँव! वह उड़ गया।' },
  },
  moral: {
    key: 'Moral', word: 'NEVER GIVE UP', hindi: 'हार मत मानो', ink: '#c2185b',
    say: { en: 'Think and try. Never give up! Where there is a will, there is a way.', hi: 'सोचो और कोशिश करो। कभी हार मत मानो! जहाँ चाह, वहाँ राह।' },
  },
};

/** How long each step stays up, in ms; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, hot: 8000, thirsty: 12000, pot: 9000, low: 10000, think: 10000, drop: 10500, up: 9500, drink: 9500, happy: 9000, moral: 10000 };

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/* ------------------------------------------------------- the crow's part -- */

/** A crow with its part to play: `path` and `play` as perform.js reads them. */
function crow(id, path, play, more = {}) {
  const k = CROW.k;
  const used = Object.fromEntries(Object.entries(CROW.moves).filter(([name]) => play.some((p) => p.move === name)));
  const first = path[0].at;
  return {
    id, model: 'realcrow', position: at(...first), scale: at(k, k, k), contact: false,
    perform: { moves: used, play, path: path.map((p) => ({ ...p, t: round(p.t) })), ...more },
  };
}

/** Where the beak is when the crow stands at `where`, turned `yaw` and tipped `pitch` (degrees; nose down is negative). */
function beakAt(where, yaw = 0, pitch = 0) {
  const tip = -pitch * DEG;
  const { fwd, up } = CROW.beak;
  const y = up * Math.cos(tip) - fwd * Math.sin(tip);
  const ahead = up * Math.sin(tip) + fwd * Math.cos(tip);
  return [round(where[0] + ahead * Math.sin(yaw * DEG)), round(where[1] + y), round(where[2] + ahead * Math.cos(yaw * DEG))];
}

/** Sitting still on the bough, looking about. */
const onBough = (t = 0) => ({ t, at: BOUGH, yaw: 25, stop: true });

/**
 * One trip for one pebble, starting at second `T` on the rim: turn, hop down
 * to the heap, bend and pick a pebble up, hop back up to the rim, lean in and
 * let it go. Returns the crow's places, the pebble's places, and the second
 * the pebble lands in the water.
 */
function trip(T, n) {
  const P = (t, where, more = {}) => ({ t: T + t, at: where, stop: true, ...more });
  const crowPath = [
    P(0, RIM, { yaw: -90 }),
    P(0.22, RIM, { yaw: 90, arc: 0.22 }),
    P(0.7, ATHEAP, { yaw: 90 }),
    P(0.92, ATHEAP, { yaw: 90, pitch: -40 }),
    P(1.05, ATHEAP, { yaw: 90, pitch: -40 }),
    P(1.25, ATHEAP, { yaw: 90 }),
    P(1.45, ATHEAP, { yaw: -90, arc: 0.26 }),
    P(1.95, RIM, { yaw: -90 }),
    P(2.15, RIM, { yaw: -90, pitch: -35 }),
    P(2.3, RIM, { yaw: -90, pitch: -35 }),
    P(2.55, RIM, { yaw: -90 }),
  ];
  const pick = T + 1.0;
  const letGo = T + 2.25;
  const fall = 0.3;
  const water = levelAfter(n);
  // In the beak from the moment it is picked up until it is let go: wherever the beak is, never under the ground.
  const beak = (p) => { const b = beakAt(p.at, p.yaw, p.pitch ?? 0); b[1] = Math.max(b[1], round(STONE * 0.5)); return b; };
  const carried = crowPath.filter((p) => p.t > pick && p.t < letGo);
  const heapTop = [HEAP.x, round(STONE * 0.9), HEAP.z];
  const pebblePath = [
    { t: 0, at: heapTop, size: TINY, stop: true },
    { t: round(pick - 0.02), at: heapTop, size: TINY, stop: true },
    { t: round(pick), at: beak({ at: ATHEAP, yaw: 90, pitch: -40 }), size: 1, stop: true }, // a size is held until the next one names it
    ...carried.map((p) => ({ t: p.t, at: beak(p), stop: true, ...(p.arc ? { arc: p.arc } : {}) })),
    { t: letGo, at: beak({ at: RIM, yaw: -90, pitch: -35 }), stop: true },
    { t: round(letGo + fall), at: [round(POT.x + 0.03), water, POT.z] },
    { t: round(letGo + fall + 0.05), at: [round(POT.x + 0.03), round(water - 0.04), POT.z], size: TINY, stop: true },
  ];
  return { crowPath, pebblePath, pick, plop: round(letGo + fall) };
}

/** The pot as it is on a step: water `low` below the rim, `had` pebbles in it, and when pebbles land or the beak sips. */
function pot(id, { low = WATER.low, had = 0, plops = [], sips = [] } = {}) {
  return {
    id, build: 'crowpot', contact: false,
    params: { low: round(low), rise: WATER.rise, had, plops: plops.map(round).join(','), sips: sips.map(round).join(','), stone: round(STONE / GROWN) },
    position: at(POT.x, 0, POT.z), scale: at(GROWN, GROWN, GROWN),
  };
}

/** The heap of pebbles as it is on a step: `count` in it, and the seconds the crow takes one. */
function heap(id, count, gone = []) {
  return {
    id, build: 'pebbleheap', contact: false,
    params: { count, gone: gone.map(round).join(','), stone: STONE },
    position: at(HEAP.x, 0, HEAP.z),
  };
}

const word = (beat) => {
  const made = sign(beat.key, beat.word, beat.hindi, beat.ink);
  objects.push(...made);
  return ids(made);
};

/* 1. Hello: the crow on the dead tree, the pot and the heap already in the yard. */
const potFirst = pot('potLow');
const heapFull = heap('heapFull', 8);
objects.push(potFirst, heapFull);
const crow1 = crow('crow1', [onBough(0)], [{ t: 0, move: 'look' }], { loop: [0, 4] });
objects.push(crow1);
step(BEATS.hello.say, LENGTH.hello, { show: [...word(BEATS.hello), crow1.id, potFirst.id, heapFull.id] });

/* 2. Hot: the crow on the tree, beak open in the heat, looking about. */
const crow2 = crow('crow2', [onBough(0), { t: 2.5, at: BOUGH, yaw: -20, stop: true }, { t: 5, at: BOUGH, yaw: 25, stop: true }], [
  { t: 0, move: 'look' }, { t: 3.2, move: 'caw' }, { t: 4.8, move: 'look' },
], { loop: [0, 5] });
objects.push(crow2);
step(BEATS.hot.say, LENGTH.hot, { show: [...word(BEATS.hot), crow2.id, potFirst.id, heapFull.id] });

/* 3. Thirsty: off the tree, out over the yard, down to the dry pump (nothing comes), on round, and back to the tree. */
const PUMP_TOP = [PUMP.x, round(library[need('realhandpump')].height + 0.01), PUMP.z];
const crow3 = crow('crow3', [
  onBough(0),
  { t: 1.0, at: BOUGH, yaw: 25, stop: true },
  { t: 1.6, at: [round(BOUGH[0] - 0.6), 2.1, -4.3] },
  { t: 3.0, at: [-1.5, 3.1, -6.8] },
  { t: 4.6, at: [1.4, 2.9, -6.0] },
  { t: 5.9, at: [PUMP_TOP[0], round(PUMP_TOP[1] + 0.35), PUMP_TOP[2]] },
  { t: 6.5, at: PUMP_TOP, yaw: -60, stop: true },
  { t: 7.6, at: PUMP_TOP, yaw: -110, stop: true },
  { t: 8.4, at: [3.2, 2.4, -2.6] },
  { t: 9.6, at: [0.6, 2.7, -2.4] },
  { t: 10.6, at: [round(BOUGH[0] + 0.5), 1.75, -3.2] },
  { t: 11.2, at: BOUGH, yaw: 25, pitch: -18, stop: true },
  { t: 11.6, at: BOUGH, yaw: 25, stop: true },
], [
  { t: 0, move: 'look' }, { t: 0.9, move: 'fly', fade: 0.2 }, { t: 6.2, move: 'flare', fade: 0.2 }, { t: 6.55, move: 'look', fade: 0.3 },
  { t: 7.7, move: 'fly', fade: 0.2 }, { t: 10.9, move: 'flare', fade: 0.2 }, { t: 11.3, move: 'look', fade: 0.3 },
], { bank: 0.4 });
objects.push(crow3);
step(BEATS.thirsty.say, LENGTH.thirsty, { show: [...word(BEATS.thirsty), crow3.id, potFirst.id, heapFull.id] });

/* 4. Pot: off the tree and down onto the rim of the pot. */
const crow4 = crow('crow4', [
  onBough(0),
  { t: 1.4, at: BOUGH, yaw: 60, stop: true },
  { t: 2.0, at: [round(BOUGH[0] + 0.4), 1.7, -3.0] },
  { t: 2.9, at: [-0.4, 1.25, -1.9] },
  { t: 3.5, at: RIM, yaw: -90, pitch: -15, stop: true },
  { t: 3.9, at: RIM, yaw: -90, stop: true },
], [
  { t: 0, move: 'look' }, { t: 1.3, move: 'fly', fade: 0.2 }, { t: 3.2, move: 'flare', fade: 0.2 }, { t: 3.7, move: 'look', fade: 0.3 },
], { bank: 0.3 });
objects.push(crow4);
step(BEATS.pot.say, LENGTH.pot, { show: [...word(BEATS.pot), crow4.id, potFirst.id, heapFull.id] });

/* 5. The water is low: he leans in, as far as he can, twice, and cannot reach it. */
const crow5 = crow('crow5', [
  { t: 0, at: RIM, yaw: -90, stop: true },
  { t: 2.4, at: RIM, yaw: -90, stop: true },
  { t: 2.9, at: RIM, yaw: -90, pitch: -55, stop: true },
  { t: 3.7, at: RIM, yaw: -90, pitch: -55, stop: true },
  { t: 4.1, at: RIM, yaw: -90, stop: true },
  { t: 5.0, at: RIM, yaw: -90, stop: true },
  { t: 5.5, at: RIM, yaw: -90, pitch: -58, stop: true },
  { t: 6.4, at: RIM, yaw: -90, pitch: -58, stop: true },
  { t: 6.8, at: RIM, yaw: -90, stop: true },
], [{ t: 0, move: 'look' }]);
objects.push(crow5);
step(BEATS.low.say, LENGTH.low, { show: [...word(BEATS.low), crow5.id, potFirst.id, heapFull.id] });

/* 6. He thinks, looking this way and that, and then at the pebbles; the heap is right there beside him. */
const crow6 = crow('crow6', [
  { t: 0, at: RIM, yaw: -90, stop: true },
  { t: 1.5, at: RIM, yaw: -40, stop: true },
  { t: 3.0, at: RIM, yaw: -140, stop: true },
  { t: 4.4, at: RIM, yaw: -90, stop: true },
  { t: 5.4, at: RIM, yaw: 90, stop: true, arc: 0.06 },
  { t: 5.8, at: RIM, yaw: 90, pitch: -25, stop: true },
  { t: 7.5, at: RIM, yaw: 90, pitch: -25, stop: true },
], [{ t: 0, move: 'look' }, { t: 5.9, move: 'caw' }, { t: 7.5, move: 'look' }]);
objects.push(crow6);
step(BEATS.think.say, LENGTH.think, { show: [...word(BEATS.think), crow6.id, potFirst.id, heapFull.id] });

/* 7 and 8. One pebble at a time: three trips, then three more, and the water comes up with each. */
function trips(id, starts, done) {
  const made = starts.map((T, i) => trip(T, done + i + 1));
  const path = made.flatMap((m) => m.crowPath);
  const crowId = crow(`crow${id}`, path, [{ t: 0, move: 'look' }]);
  const pebbles = made.map((m, i) => ({
    id: `pebble${id}${i + 1}`, build: 'pebble', contact: false,
    params: { stone: STONE, seed: 7 + done + i },
    position: at(...m.pebblePath[0].at),
    perform: { path: m.pebblePath.map((p) => ({ ...p, t: round(p.t) })) },
  }));
  return { crow: crowId, pebbles, plops: made.map((m) => m.plop), picks: made.map((m) => m.pick) };
}

const first = trips('7', [0.6, 3.4, 6.2], 0);
const pot7 = pot('potDrop', { plops: first.plops });
const heap7 = heap('heapDrop', 8, first.picks);
objects.push(first.crow, ...first.pebbles, pot7, heap7);
step(BEATS.drop.say, LENGTH.drop, { show: [...word(BEATS.drop), first.crow.id, ...ids(first.pebbles), pot7.id, heap7.id] });

const second = trips('8', [0.3, 2.95, 5.6], 3);
const pot8 = pot('potUp', { low: WATER.low - 3 * WATER.rise, had: 3, plops: second.plops });
const heap8 = heap('heapUp', 5, second.picks);
objects.push(second.crow, ...second.pebbles, pot8, heap8);
step(BEATS.up.say, LENGTH.up, { show: [...word(BEATS.up), second.crow.id, ...ids(second.pebbles), pot8.id, heap8.id] });

/* 9. He drinks: the beak goes down to the water, he lifts his head to swallow, three times. */
const FULL = { low: WATER.low - 6 * WATER.rise, had: 6 };
const sipsAt = [2.3, 4.3, 6.3];
const crow9 = crow('crow9', [
  { t: 0, at: RIM, yaw: -90, stop: true },
  ...sipsAt.flatMap((s) => [
    { t: s - 0.4, at: RIM, yaw: -90, stop: true },
    { t: s, at: RIM, yaw: -90, pitch: -50, stop: true },
    { t: s + 0.35, at: RIM, yaw: -90, pitch: -50, stop: true },
    { t: s + 0.85, at: RIM, yaw: -90, pitch: 25, stop: true },
    { t: s + 1.3, at: RIM, yaw: -90, pitch: 25, stop: true },
  ]),
  { t: 8.0, at: RIM, yaw: -90, stop: true },
], [{ t: 0, move: 'look' }]);
const pot9 = pot('potSip', { ...FULL, sips: sipsAt.map((s) => s + 0.05) });
const heapLeft = heap('heapLeft', 2);
objects.push(crow9, pot9, heapLeft);
step(BEATS.drink.say, LENGTH.drink, { show: [...word(BEATS.drink), crow9.id, pot9.id, heapLeft.id] });

/* 10. Happy: he caws, then flies up and away over the houses. */
const crow10 = crow('crow10', [
  { t: 0, at: RIM, yaw: -90, stop: true },
  { t: 0.6, at: RIM, yaw: -20, stop: true },
  { t: 3.4, at: RIM, yaw: -20, stop: true },
  { t: 4.0, at: [-0.6, 1.2, -1.6] },
  { t: 5.2, at: [-2.4, 2.8, -4.5] },
  { t: 6.6, at: [-5.5, 5.5, -10], size: 0.6 },
  { t: 7.6, at: [-8, 8, -15], size: TINY, stop: true },
], [{ t: 0, move: 'look' }, { t: 1.0, move: 'caw' }, { t: 3.3, move: 'fly', fade: 0.15 }], { bank: 0.4 });
const potFull = pot('potFull', FULL);
objects.push(crow10, potFull);
step(BEATS.happy.say, LENGTH.happy, { show: [...word(BEATS.happy), crow10.id, potFull.id, heapLeft.id] });

/* 11. The moral: the full pot, the pebbles left over, and the crow back on its tree, content. */
const crow11 = crow('crow11', [onBough(0)], [{ t: 0, move: 'look' }], { loop: [0, 4] });
objects.push(crow11);
step(BEATS.moral.say, LENGTH.moral, { show: [...word(BEATS.moral), crow11.id, potFull.id, heapLeft.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Thirsty Crow, the first story told in the story pattern (see tools/build/storycrow.js): "Hello kids!" under the title, then one beat of the story a step, each with its key word in solid letters and Hindi on a card, the scene acting it, and the moral last. ' +
    'In a dry village yard on a hot day: the crow sits in a dead tree, flies about looking for water (down to the dry hand pump), lands on a low clay pot a step in front of the child, leans in and cannot reach the low water, ' +
    'thinks, then carries pebbles from the heap beside the pot one by one; each plops in and the water comes up, until he can drink. He caws and flies away. Moral: never give up. ' +
    'Covers the sheet\'s LKG English "Story: The Thirsty Crow" and LKG/UKG Hindi "कहानी: प्यासा कौआ". The crow\'s trips, the pebbles and the water are all on one beat, written in the tool (`trip`).',
  budget: {
    distinctProps: 8,
    why:
      'A village edge in May is known by its houses (mud, thatch and an older one), the mud walls between them, the dry hand pump with its bucket and clay pot, and a rope cot in the sun. ' +
      'Every one is small and light (the eight together are under 15,000 triangles); the story\'s own things, the pot, the pebbles and the water, are built from numbers.',
  },
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
