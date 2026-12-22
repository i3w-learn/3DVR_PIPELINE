#!/usr/bin/env node
/**
 * Lay the patterns lesson out at a stall in a village haat.
 *
 *   node tools/build/patterns.js     rewrites app/stages/haat.json
 *                                    and app/lessons/math-nur-patterns.json
 *
 * The child stands in a weekly village market (a haat) on packed earth, in
 * front of a seller's long wooden table under his cloth stall, with other
 * stalls, a chaat cart, a buffalo and the village's mud and thatched houses
 * all round. On the table a pattern builds itself, one thing at a time, in
 * time with the voice: "Red ball, blue ball, red ball, blue ball, red ball."
 * Then a "?" stands in the empty place, the voice asks "What comes next?",
 * and the right thing drops into it.
 *
 *   colour       red ball, blue ball (AB)
 *   size         big pot, small pot (AB)
 *   fruit        apple, banana (AB)
 *   flowers      orange marigold, red rose, red rose (ABB)
 *   toys         teddy, car, duck (ABC)
 *   growing      piles of one, two, three, four blocks: then five
 *   everywhere   the marigold garland over the stall, orange and yellow again and again
 *
 * The sheet asked for: Nursery Maths "Simple patterns", LKG Maths "Patterns",
 * UKG Maths "Patterns".
 *
 * WHEN a thing arrives is written here, in seconds from the start of its step
 * (`BEAT`), and played by `perform` (app/src/behaviours/perform.js): before its
 * second it is too small to see, then it drops onto the table. The voice is
 * written to the same beat. If a recorded line runs slower or faster, change
 * the beat of that step, not the words.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'math-nur-patterns';
const STAGE = 'haat';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));

/* ------------------------------------------------------- the place -- */

/** The seller's long table, straight ahead of the child. */
const TABLE = { z: -2.0, scale: [2.0, 0.95, 0.78] };
const TOP = round(library.realwoodtable.height * TABLE.scale[1]);

/** The six places along the table, left to right; the sixth is the one asked about. */
const SLOTS = [-1.4, -0.84, -0.28, 0.28, 0.84, 1.4];
const ROW_Z = round(TABLE.z + 0.05);

/**
 * The village round the haat: a ring of houses and shops 14 metres out, each
 * facing the middle, one every 26 degrees, so that wherever the child looks
 * the ground ends at a house and not at a flat field to the sky. The old
 * house straight ahead stands back behind the stall.
 */
const VILLAGE = [
  ['realoldhouse', 0, 16.5], ['realthatchhouse', 26], ['realverandahouse', 52], ['realmudhouse', 78], ['realshophouse', 104],
  ['realthatchhouse', 130], ['realverandahouse', 156], ['realoldhouse', 182], ['realmudhouse', 208], ['realkiranashop', 234],
  ['realshophouse', 260], ['realmudhouse', 286], ['realthatchhouse', 312], ['realverandahouse', 336],
];
function village() {
  return VILLAGE.map(([model, deg, far = 14]) => {
    const a = (deg * Math.PI) / 180;
    const x = far * Math.sin(a), z = -far * Math.cos(a);
    // Turned so its front (+z) looks at the middle of the haat.
    const yaw = (Math.atan2(-x, -z) * 180) / Math.PI;
    return { model: need(model), position: at(x, 0, z), rotation: `0 ${n3(yaw)} 0`, contact: false };
  });
}

const props = [
  // The seller's table and, behind it, his stall with its cloth roof.
  { model: need('realwoodtable'), position: at(0, 0, TABLE.z), scale: TABLE.scale.map(n3).join(' '), contact: false },
  { model: need('realclothstall'), position: '0 0 -4.7', scale: '1.3 1.3 1.3', contact: false },

  // Down the left of the lane: a long market stall, a cloth stall, an umbrella stall with pots under it.
  { model: need('realmarketstall'), position: '-6.4 0 -3.4', rotation: '0 90 0', contact: false },
  { model: need('realclothstall'), position: '-4.8 0 2.8', rotation: '0 100 0', contact: false },
  { model: need('realumbrella'), position: '-3.4 0 -6.6', scale: '1.3 1.3 1.3', contact: false },
  { model: need('realclaypot'), position: '-3.6 0 -6.2', scale: '1.4 1.4 1.4', contact: false },
  { model: need('realclaypot'), position: '-3.0 0 -6.9', rotation: '0 40 0', scale: '1.2 1.2 1.2', contact: false },

  // Down the right: another stall, a potter's pots on the ground, a chaat cart behind the child. (Matkas and baskets were tried: at 12,000 and 9,000 triangles each they cost more than the whole village.)
  { model: need('realfairstall'), position: '6.2 0 -3.2', rotation: '0 -90 0', contact: false },
  { model: need('realclaypot'), position: '4.0 0 -1.2', scale: '1.6 1.6 1.6', contact: false },
  { model: need('realclaypot'), position: '4.5 0 -1.5', rotation: '0 50 0', scale: '1.3 1.3 1.3', contact: false },
  { model: need('realclaypot'), position: '4.2 0 -0.6', rotation: '0 110 0', scale: '1.1 1.1 1.1', contact: false },
  { model: need('realclaypot'), position: '4.9 0 -0.9', scale: '1.8 1.8 1.8', contact: false },
  { model: need('realchaatcartlight'), position: '4.4 0 4.2', rotation: '0 -120 0', contact: false },

  // The village round the haat (`VILLAGE`, below): houses and shops in a ring, so the ground ends in walls, not in a field.
  ...village(),

  // Life in the haat: a buffalo by a hay bale, a goat, a rope cot.
  { model: need('realbuffalo'), position: '-8.2 0 7.5', rotation: '0 120 0', contact: false },
  { model: need('realhaybale'), position: '-7.2 0 9.2', rotation: '0 20 0', scale: '1.4 1.4 1.4', contact: false },
  { model: need('realgoat'), position: '2.8 0 2.6', rotation: '0 -140 0', contact: false },
  { model: need('realcharpai'), position: '-3.2 0 -8.6', rotation: '0 10 0', scale: '1.2 1.2 1.2', contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A haat: the weekly market of a village, on dusty ground. Straight ahead is a seller\'s long wooden table under his cloth stall; down the left a long market stall, a cloth stall and an umbrella with pots; ' +
    'down the right another stall and a potter\'s pots on the ground; behind the child a chaat cart, a buffalo by a hay bale and a goat. A ring of mud, thatched and old village houses and shops closes every side, ' +
    'so there is no green field and no hill (Manas, 16 December 2026). Made for the patterns lesson, which lays a pattern out along the table one thing at a time. ' +
    'WRITTEN BY tools/build/patterns.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116, _comment: 'Dimmed so the sun, not the sky, lights the haat: that is what makes a shadow dark.' },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40, dry: '#f3d9b8', _comment: 'Dust, not earth: the earth picture is mossy and reads as grass from the child\'s seat.' },
  sun: {
    position: '-10 11 7', color: '#fff3e0', intensity: 2.3,
    _comment: 'To the child\'s left and a little behind: every thing on the table throws a clear dark shadow to the right and away across the table top.',
  },
  light: { sky: '#dde7ee', ground: '#a8926e', intensity: 0.27 },
  fog: { color: '#d8dfe2', near: 36, far: 120 },
  shadows: true,
  shadow: { extent: 14, mapSize: 3072, centre: '0 0 -2.4', contactLift: 0.015, _comment: 'A small box round the table, so the shadows of the things on it are sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where a name hangs: over the table, in front of the stall's cloth roof, high enough to leave the garland under it in view. */
const WHERE = {
  word: { x: 0, y: 2.78, z: -2.9, most: 0.5, widest: 3.4 },
  hindi: { y: 2.26, height: 0.36 },
};

/** Ink for the names. None is yellow: the card under them is. */
const INK = { title: '#7b2fb5', red: '#d6332b', blue: '#1c5fc0', size: '#b4531c', fruit: '#2f8f3a', flower: '#c2185b', toys: '#00756b', grow: '#6a3d9a' };

/**
 * One kind of thing that goes in a pattern: its model, how big it is made
 * (its longest side, in metres), and how it lies on the table.
 */
const KINDS = {
  red: { model: 'realredball', size: 0.3, bounce: true },
  blue: { model: 'realblueball', size: 0.3, bounce: true },
  bigpot: { model: 'realclaypot', size: 0.5 },
  smallpot: { model: 'realclaypot', size: 0.26 },
  apple: { model: 'realapple', size: 0.3 },
  banana: { model: 'realbanana', size: 0.46, yaw: 20 },
  marigold: { model: 'realgenda', size: 0.4, pot: true },
  rose: { model: 'realrose', size: 0.42, pot: true },
  teddy: { model: 'realteddylight', size: 0.34, yaw: 15 },
  car: { model: 'realtoycar', size: 0.42, yaw: -90, roll: true },
  duck: { model: 'realrubberduck', size: 0.32, yaw: 20 },
};

/**
 * The patterns. `row` is the five things shown, in the order they come;
 * `answer` is the sixth. `beat` is the second each of the five arrives, then
 * the second the "?" appears, then the second the answer drops in.
 * Measured from the recorded English clips (Whisper word times, 2026-12-19).
 */
const PATTERNS = [
  {
    key: 'Colour', word: 'RED BLUE', hindi: 'लाल नीला', ink: [INK.red, INK.blue],
    row: ['red', 'blue', 'red', 'blue', 'red'], answer: 'blue',
    beat: [0.2, 1.2, 2.0, 3.0, 4.0, 5.0, 6.5],
    say: { en: 'Red ball, blue ball, red ball, blue ball, red ball. What comes next? A blue ball!', hi: 'लाल गेंद, नीली गेंद, लाल गेंद, नीली गेंद, लाल गेंद। आगे क्या आएगा? नीली गेंद!' },
  },
  {
    key: 'Size', word: 'BIG SMALL', hindi: 'बड़ा छोटा', ink: [INK.size, INK.size],
    row: ['bigpot', 'smallpot', 'bigpot', 'smallpot', 'bigpot'], answer: 'smallpot',
    beat: [0.2, 1.1, 2.1, 3.0, 4.0, 4.9, 6.4],
    say: { en: 'Big pot, small pot, big pot, small pot, big pot. What comes next? A small pot!', hi: 'बड़ा गमला, छोटा गमला, बड़ा गमला, छोटा गमला, बड़ा गमला। आगे क्या आएगा? छोटा गमला!' },
  },
  {
    key: 'Fruit', word: 'APPLE BANANA', hindi: 'सेब केला', ink: [INK.red, INK.fruit],
    row: ['apple', 'banana', 'apple', 'banana', 'apple'], answer: 'banana',
    beat: [0.2, 0.8, 1.3, 1.9, 2.4, 3.0, 4.6],
    say: { en: 'Apple, banana, apple, banana, apple. What comes next? A banana!', hi: 'सेब, केला, सेब, केला, सेब। आगे क्या आएगा? केला!' },
  },
  {
    key: 'Flowers', word: 'FLOWERS', hindi: 'फूल', ink: [INK.flower],
    row: ['marigold', 'rose', 'rose', 'marigold', 'rose'], answer: 'rose',
    beat: [0.2, 1.2, 1.6, 2.1, 2.8, 3.2, 4.8],
    say: { en: 'Orange, red, red. Orange, red. What comes next? Another red flower!', hi: 'नारंगी, लाल, लाल। नारंगी, लाल। आगे क्या आएगा? एक और लाल फूल!' },
  },
  {
    key: 'Toys', word: 'TOYS', hindi: 'खिलौने', ink: [INK.toys],
    row: ['teddy', 'car', 'duck', 'teddy', 'car'], answer: 'duck',
    beat: [0.2, 0.9, 1.6, 2.3, 3.0, 3.5, 4.8],
    say: { en: 'Teddy, car, duck. Teddy, car. What comes next? The duck!', hi: 'टेडी, गाड़ी, बत्तख। टेडी, गाड़ी। आगे क्या आएगा? बत्तख!' },
  },
];

/** The pattern that grows: piles of one to five blocks, the fifth asked about. */
const GROWING = {
  key: 'Grow', word: 'GROWING', hindi: 'बढ़ता पैटर्न', ink: INK.grow,
  block: 0.15, colors: ['#d6332b', '#f2a900', '#1c6fd0', '#2f8f3a', '#7b2fb5'],
  places: [-1.12, -0.56, 0, 0.56, 1.12],
  beat: [0.2, 1.2, 2.3, 3.2, 4.2, 5.6],
  say: { en: 'One block, two blocks, three blocks, four blocks. What comes next? Five blocks! This pattern grows.', hi: 'एक ब्लॉक, दो ब्लॉक, तीन ब्लॉक, चार ब्लॉक। आगे क्या आएगा? पाँच ब्लॉक! यह पैटर्न बढ़ता जाता है।' },
};

const HELLO = { key: 'Title', word: 'PATTERNS', hindi: 'पैटर्न', ink: INK.title, say: { en: 'Hello kids! Today we will learn patterns. A pattern goes on again and again.', hi: 'नमस्ते बच्चो! आज हम पैटर्न सीखेंगे। पैटर्न बार-बार दोहराया जाता है।' } };
const BYE = { say: { en: 'Patterns are everywhere! This garland goes orange, yellow, orange, yellow. Can you make a pattern?', hi: 'पैटर्न हर जगह हैं! इस माला में नारंगी, पीला, नारंगी, पीला आता है। क्या तुम भी एक पैटर्न बना सकते हो?' } };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7500, pattern: 11000, bye: 10000 };

/** How long a thing takes to drop onto the table, and from how high. */
const DROP = { time: 0.45, high: 0.55 };
const TINY = 0.0001;

/**
 * The part a thing plays: too small to see until second `t`, then it drops
 * from over its place onto the table and is there for the rest of the step.
 * `turn` is how it is turned ([yaw, pitch, roll], degrees), held all the way.
 * A ball lands with a little bounce; a car rolls the last bit of the way.
 */
function dropIn(home, t, turn, { bounce = false, roll = false, moves, play } = {}) {
  const [yaw, pitch, roll0] = turn;
  const pose = { yaw, pitch, roll: roll0 };
  const over = [home[0], round(home[1] + DROP.high), home[2]];
  const p = (time, where, size, more = {}) => ({ t: round(time), at: where, size, ...pose, stop: true, ...more });
  let path;
  if (roll) {
    // It comes along the table from the right, as a toy car is pushed.
    const from = [round(home[0] + 0.45), home[1], home[2]];
    path = [p(0, from, TINY), p(t, from, TINY), p(t + 0.15, from, 1), p(t + 0.15 + 0.7, home, 1)];
  } else if (bounce) {
    const up = [home[0], round(home[1] + 0.09), home[2]];
    path = [p(0, over, TINY), p(t, over, TINY), p(t + DROP.time, home, 1), p(t + DROP.time + 0.16, up, 1), p(t + DROP.time + 0.32, home, 1)];
  } else {
    path = [p(0, over, TINY), p(t, over, TINY), p(t + DROP.time, home, 1)];
  }
  const score = { path };
  if (moves) { score.moves = moves; score.play = play; }
  return score;
}

/**
 * A flower is not laid on a table: it grows in a small clay pot, as it is
 * sold at a haat. The pot is its own object that drops in with the flower.
 */
const POT = { model: 'realclaypot', tall: 0.2, sink: 0.04 };

/** A model made `size` metres along its longest side, with its foot at `home`. */
function piece(id, kind, x, t) {
  const k = KINDS[kind];
  const box = library[need(k.model)];
  const s = k.size / Math.max(box.width, box.height, box.depth);
  const home = [round(x), k.pot ? round(TOP + POT.tall - POT.sink) : TOP, ROW_Z];
  const made = {
    id, model: k.model, contact: false,
    position: at(...home),
    scale: at(s, s, s),
    perform: dropIn(home, t, [k.yaw ?? 0, 0, 0], {
      bounce: k.bounce, roll: k.roll,
      ...(k.spin ? { moves: { spin: { clip: k.spin } }, play: [{ t: 0, move: 'spin' }] } : {}),
    }),
  };
  return made;
}

/** The "?" that stands in the empty place while the voice asks: there from second `from` until the answer lands at `to`. */
function question(id, x, from, to, y = TOP + 0.24) {
  const where = [round(x), round(y), ROW_Z];
  const p = (time, size) => ({ t: round(time), at: where, size, stop: true });
  return {
    id, build: 'glyph', contact: false, castShadow: false,
    params: { char: '?', height: 0.34, card: '#ffffff' },
    position: at(...where),
    perform: { path: [p(0, TINY), p(from, TINY), p(from + 0.3, 1), p(to - 0.15, 1), p(to, TINY)] },
  };
}

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);

/** A name whose words may each be in their own colour ("RED" in red, "BLUE" in blue). */
function name(key, word, hindi, inks) {
  const made = sign(key, word, hindi, inks[0]);
  let i = 0;
  for (const one of made) if (one.build === 'letter3d') { one.params.color = inks[Math.min(i, inks.length - 1)]; i += 1; }
  return made;
}

/** The things of a step: a piece, and the pot it grows in if it is a flower. */
function pieces(id, kind, x, t) {
  const made = piece(id, kind, x, t);
  if (!KINDS[kind].pot) return [made];
  const box = library[need(POT.model)];
  const s = POT.tall / box.height;
  const home = [round(x), TOP, ROW_Z];
  const pot = { id: `${id}Pot`, model: POT.model, contact: false, position: at(...home), scale: at(s, s, s), perform: dropIn(home, t, [0, 0, 0]) };
  return [pot, made];
}

const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// The garland hangs across the front of the stall, under its roof, as a toran is tied over a shop on a
// festival day: the pattern the last step points at. Its top is just under the Hindi card, and it
// sags to well over the tallest thing on the table.
const GARLAND = { scale: 1.2, top: 2.05, z: -3.7 };
const garland = {
  id: 'garland', model: need('realgarland'), contact: false, castShadow: false,
  position: at(0, round(GARLAND.top - library.realgarland.height * GARLAND.scale), GARLAND.z), scale: at(GARLAND.scale, GARLAND.scale, GARLAND.scale),
};
objects.push(garland);

// "Hello kids!": the title over the table, and a finished row of red and blue balls on it.
const title = name(HELLO.key, HELLO.word, HELLO.hindi, [HELLO.ink]);
// Already lying there when the lesson opens: the first picture the child sees is a finished pattern.
const helloRow = ['red', 'blue', 'red', 'blue', 'red', 'blue'].map((kind, i) => { const made = piece(`hello${i + 1}`, kind, SLOTS[i], 0); delete made.perform; return made; });
objects.push(...title, ...helloRow);
step(HELLO.say, LENGTH.hello, { show: [...ids(title), ...ids(helloRow), garland.id] });

for (const pattern of PATTERNS) {
  const label = name(pattern.key, pattern.word, pattern.hindi, pattern.ink);
  const row = pattern.row.flatMap((kind, i) => pieces(`${pattern.key.toLowerCase()}${i + 1}`, kind, SLOTS[i], pattern.beat[i]));
  const ask = question(`ask${pattern.key}`, SLOTS[5], pattern.beat[5], pattern.beat[6]);
  const answer = pieces(`${pattern.key.toLowerCase()}Answer`, pattern.answer, SLOTS[5], pattern.beat[6]);
  objects.push(...label, ...row, ask, ...answer);
  step(pattern.say, LENGTH.pattern, { show: [...ids(label), ...ids(row), ask.id, ...ids(answer), garland.id] });
}

// The pattern that grows: a pile of one block, then two, three, four, and the fifth asked about.
{
  const g = GROWING;
  const label = name(g.key, g.word, g.hindi, [g.ink]);
  const piles = g.places.map((x, i) => {
    const home = [round(x), TOP, ROW_Z];
    return {
      id: `pile${i + 1}`, build: 'blockstack', contact: false,
      params: { count: i + 1, size: g.block, colors: g.colors.slice(0, i + 1).join(',') },
      position: at(...home),
      perform: dropIn(home, i < 4 ? g.beat[i] : g.beat[5], [0, 0, 0]),
    };
  });
  const ask = question('askGrow', g.places[4], g.beat[4], g.beat[5], TOP + 0.4);
  objects.push(...label, ...piles, ask);
  step(g.say, LENGTH.pattern, { show: [...ids(label), ...ids(piles), ask.id, garland.id] });
}

// "Patterns are everywhere!": the table is cleared, so the eye goes to the garland over it, under the title again.
step(BYE.say, LENGTH.bye, { show: [...ids(title), garland.id] });

/** The checker allows a place four different models; this haat has many more, and the lesson its own things. */
const BUDGET = {
  triangles: 360000,
  drawCalls: 180,
  distinctProps: 18,
  why:
    'A haat is known by its stalls and what stands round them: the seller\'s table and cloth stall, a long market stall, two more stalls, an umbrella stall, a potter\'s pots, a chaat cart, ' +
    'a buffalo, a hay bale, a goat, a rope cot, and mud, thatched and old village houses closing every side so there is no green field. ' +
    'The lesson places every pattern\'s things at once (the checker counts them all, twice over because of the sun shadows), but a step shows one pattern of six things. ' +
    'The heaviest are the marigolds and roses of the flower pattern (16,000 and 10,000 triangles each), each in its own small pot, shown only in that step; the most any one step draws is about 144,000 with the haat (the flower step), before shadows.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Patterns, laid out on a seller\'s long table in a village haat. "Hello kids!" first, under PATTERNS, over a finished row of red and blue balls. ' +
    'Then five patterns, each building itself one thing at a time in time with the voice, and each ending with a "?" in the sixth place while the voice asks "What comes next?", and the right thing dropping into it: ' +
    'red ball / blue ball; big pot / small pot; apple / banana; marigold / rose / rose (ABB); teddy / car / duck (ABC). ' +
    'Then a pattern that grows: piles of one, two, three, four toy blocks, and five. The last step clears the table and points at the marigold garland across the stall, orange and yellow again and again: patterns are everywhere. ' +
    'Covers the sheet\'s Nursery Maths "Simple patterns", LKG Maths "Patterns" and UKG Maths "Patterns". ' +
    'When each thing arrives is written in tools/build/patterns.js (`beat`), to the pace of the voice: change it there. Words, layout and the place all come from that tool.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
