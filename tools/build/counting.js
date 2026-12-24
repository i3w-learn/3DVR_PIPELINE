#!/usr/bin/env node
/**
 * Lay the counting lessons out on the counting board, in number land.
 *
 *   node tools/build/counting.js     rewrites the four lessons below
 *
 *   math-nur-count-1-20      "1." … "20."
 *   math-nur-count-21-50     "21 to 25.", "21." … "50."
 *   math-nur-count-51-100    "51 to 55.", "51." … "100."
 *   math-nur-count-check     "Where is 7? Touch it."
 *
 * They were four rows of small number cards on a table. Numbers have a place
 * of their own now (app/stages/numberland.json, see tools/build/numbers.js for
 * one to ten), and these are laid out in it the same way: the big number, its
 * word and its Hindi name on the left of the board, and what is counted on
 * the right.
 *
 * ## Tens and ones
 *
 * The board has ten boxes. Up to ten, a thing in its own box is counted once,
 * and that is the whole of counting. Past ten it is not: nobody counts
 * forty-three things one by one, and a board of forty-three boxes teaches
 * nothing. So a TEN comes whole, as a tray of ten balls, and stands in its
 * own place on a rack over the board with the count so far written on it (10,
 * 20, 30 …); the ONES are single balls in the board's boxes, each box lit
 * with its own number as before. 43 is four trays and three balls.
 *
 * The number on the left says the same thing in colour: its tens digit is the
 * blue of the trays and its ones digit the red of the lit boxes, and so are
 * the two words of its name (FORTY in blue over THREE in red).
 *
 * A step that names five numbers at once ("21 to 25.") stands them in the
 * boxes as number tiles: 21 to 25 in boxes one to five, 26 to 30 in boxes six
 * to ten, so a tile's box is its number's ones.
 *
 * ## What is kept from each lesson as it stands
 *
 * Every step's words, clip and length, in order: they were written,
 * translated and recorded, and math-nur-numbers-1-10 plays the clips of
 * math-nur-count-1-20. This only says where things stand and what each step
 * shows. To change a sentence, edit the lesson; to change the layout, edit
 * this and run it again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { boardPlan, rackPlan } from '../../app/src/builders/board-plan.js';
import { SPACING, letterHeight, loadFont } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

/** Where the land stands the board: its face, as z. Must match app/stages/numberland.json. */
const BOARD_Z = -6;

/** The colour of the tens (trays, tens digit, tens word), of the ones (lit boxes, ones digit, ones word), and of a name that is one word for both (ELEVEN). */
const TENS = '#1557d6';
const ONES = '#cf1414';
const WHOLE = '#7b2fbe';
const CARD = '#fff3b0';

/** The one thing counted above ten: a tennis ball, the same in a box and in a tray. */
const BALL = { model: 'realtennisball', across: 0.46, colour: '#bfd400' };

/**
 * One to ten, as math-nur-numbers-1-10 counts them (tools/build/numbers.js):
 * the same things, the same colours, so that 7 here is the 7 the child met
 * there.
 */
const THINGS = [
  { id: 'gift',     model: 'realgift',       colour: '#7b2fbe' },
  { id: 'football', model: 'realsoccerball', colour: '#1557d6' },
  { id: 'apple',    model: 'realapple',      colour: '#0f8a32' },
  { id: 'banana',   model: 'realbanana',     colour: '#d6156f', tilt: 65 },
  { id: 'cup',      model: 'realcup',        colour: '#e25a00' },
  { id: 'mango',    model: 'realmango',      colour: '#00838a' },
  { id: 'orange',   model: 'realorange',     colour: '#1557d6' },
  { id: 'ball',     model: 'realtennisball', colour: '#7b2fbe' },
  { id: 'egg',      model: 'realegg',        colour: '#cf1414' },
  { id: 'coconut',  model: 'realcoconut',    colour: '#0f8a32' },
];
const FIT = { width: 0.62, height: 0.6, depth: 0.6 };

const UNITS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
const TEENS = ['TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
const DECADES = { 2: 'TWENTY', 3: 'THIRTY', 4: 'FORTY', 5: 'FIFTY', 6: 'SIXTY', 7: 'SEVENTY', 8: 'EIGHTY', 9: 'NINETY' };

/** The Hindi name of every number from one to a hundred. They follow no rule a tool could work out. */
const HINDI = [
  'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस',
  'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस', 'बीस',
  'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस', 'तीस',
  'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस', 'चालीस',
  'इकतालीस', 'बयालीस', 'तैंतालीस', 'चौवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास', 'पचास',
  'इक्यावन', 'बावन', 'तिरपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ', 'साठ',
  'इकसठ', 'बासठ', 'तिरसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर', 'सत्तर',
  'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उन्यासी', 'अस्सी',
  'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सत्तासी', 'अट्ठासी', 'नवासी', 'नब्बे',
  'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पंचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे', 'सौ',
];

/** The colour of a number tile, by the box it stands in: the ten colours of one to ten. */
const TILE_COLOURS = THINGS.map((thing) => thing.colour);

const plan = boardPlan();
const rack = rackPlan(plan);
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();

/**
 * The clear left of the board, where the number, its word and its Hindi name
 * hang. Each is a little right of the middle and a little out from the face:
 * seen from the child's seat a thing in front of the board looks further left
 * than it is, and the nudge puts it back in the middle (see numbers.js).
 *
 * A number of two digits stands in two cells side by side, a tens cell and a
 * ones cell, so a digit is always in the same place whatever stands beside it.
 * The cells are wider than a digit: seen from the child's seat a solid digit
 * shows its side as well, and in a narrower cell that side ran behind its
 * neighbour.
 * Its name is one line (ELEVEN) or two (FORTY over THREE).
 */
const LEFT = {
  number: { x: plan.numberX + 0.085, y: plan.sill + 1.52, z: BOARD_Z + 0.32, height: 1, cell: 0.9 },
  word: { x: plan.numberX + 0.045, y: plan.sill + 0.9, z: BOARD_Z + 0.25, height: 0.34, widest: 2.2 },
  lines: { first: plan.sill + 1.08, second: plan.sill + 0.68, height: 0.3 },
  hindi: { x: plan.numberX + 0.02, y: plan.sill + 0.34, under: plan.sill + 0.22, z: BOARD_Z + 0.12, height: 0.34 },
  /** "21 to 25": the first number over the last, with TO between them. */
  range: { x: plan.numberX + 0.06, from: plan.sill + 1.84, to: plan.sill + 1.42, upto: plan.sill + 0.5, z: BOARD_Z + 0.3, height: 0.78, word: 0.26 },
};

/* ------------------------------------------------------------ the pieces -- */

const number = (id, text, colour, x, y = LEFT.number.y, height = LEFT.number.height, z = LEFT.number.z) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: text, height, depth: Math.round(height * 20) / 100, drop: 3, color: colour, shadow: false },
  position: at(x, y, z),
});

const word = (id, text, colour, y, most = LEFT.word.height) => {
  const height = letterHeight(font, text, most, LEFT.word.widest);
  return {
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char: text, height, depth: Math.round(height * 30) / 100, drop: 3, color: colour, float: false, shadow: false, spacing: SPACING },
    position: at(LEFT.word.x, y, LEFT.word.z),
  };
};

const hindi = (n, y = LEFT.hindi.y) => ({
  id: `hindi${n}`, build: 'wordcard', contact: false, castShadow: false,
  params: { char: HINDI[n - 1], height: LEFT.hindi.height, card: CARD },
  position: at(LEFT.hindi.x, y, LEFT.hindi.z),
  arrive: 'pop',
});

/** The rack over the board, and the tray of ten that stands in place `t` of it. */
const RACK = { id: 'rack', build: 'tensrack', contact: false, params: {}, position: at(0, 0, BOARD_Z) };
const tray = (t) => ({
  id: `ten${t}`, build: 'tenstray', contact: false, castShadow: false,
  params: { n: t, color: TENS, ball: BALL.colour },
  position: at(rack.place(t).x, rack.place(t).y, BOARD_Z + 0.02),
  arrive: 'pop',
});

/** One ball in box `i`, and the box behind it lit with its number. */
function one(i) {
  const size = library[BALL.model];
  if (!size) throw new Error(`${BALL.model} is not in the library`);
  const scale = Math.floor((BALL.across / Math.max(size.width, size.height, size.depth)) * 20) / 20;
  const box = plan.box(i);
  return [
    {
      id: `one${i}`, model: BALL.model,
      position: at(box.x, box.y, BOARD_Z + 0.33),
      scale: at(scale, scale, scale),
      arrive: { how: 'fall', from: 0.45, duration: 0.7 },
      ring: Math.round(((size.width * scale) / 2 + 0.03) * 100) / 100,
    },
    {
      id: `lit${i}`, build: 'countlit', contact: false, castShadow: false,
      params: { n: i, color: ONES },
      position: at(box.x, box.mid, BOARD_Z + 0.012),
      arrive: 'pop',
    },
  ];
}

/** A number on a tile, standing in box `box` of the board. */
const tile = (id, text, box, colour, size = { width: 0.8, height: 0.72 }) => ({
  id, build: 'numbertile', contact: false,
  params: { char: String(text), ...size, color: colour },
  position: at(plan.box(box).x, plan.box(box).y, BOARD_Z + 0.3),
  arrive: 'pop',
});

/** The box a number's tile stands in: its ones, and box ten for a round number. */
const boxOf = (n) => ((n - 1) % 10) + 1;

/* ------------------------------------------------- a number above ten -- */

/**
 * Everything the numbers in `numbers` (each above ten) need, and what a step
 * that says one of them shows.
 *
 * `lines` is how a name is written: 2 puts the tens word over the ones word
 * (FORTY over THREE), 1 is for the lesson that only reaches twenty, where
 * every name is one word.
 */
function tensAndOnes(numbers, { lines }) {
  const objects = new Map();
  const add = (object) => { if (!objects.has(object.id)) objects.set(object.id, object); return object.id; };
  const cell = LEFT.number.cell;
  const shows = new Map();

  for (const n of numbers) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    const show = [add(RACK)];
    for (let i = 1; i <= t; i += 1) show.push(add(tray(i)));

    // The number: a tens digit and a ones digit, each in its cell and its colour. 100 is ten tens and no ones.
    if (n === 100) {
      const height = 0.8;
      const step = (font.glyphs['0'].advance / font.unitsPerEm) * (height / 0.714) * 1.12;
      ['1', '0', '0'].forEach((char, i) => {
        show.push(add(number(`hundred${i + 1}`, char, i < 2 ? TENS : ONES, LEFT.number.x + (i - 1) * step, LEFT.number.y + 0.1, height)));
      });
    } else {
      show.push(add(number(`tensDigit${t}`, String(t), TENS, LEFT.number.x - cell / 2)));
      show.push(add(number(`onesDigit${o}`, String(o), ONES, LEFT.number.x + cell / 2)));
    }

    // Its name in English.
    if (lines === 1) {
      show.push(add(t === 1 ? word(`wordTeen${n}`, TEENS[o], WHOLE, LEFT.word.y) : word(`wordTens${t}`, DECADES[t], TENS, LEFT.word.y)));
    } else if (n === 100) {
      show.push(add(word('wordHundred1', 'ONE', TENS, LEFT.lines.first, LEFT.lines.height)));
      show.push(add(word('wordHundred2', 'HUNDRED', TENS, LEFT.lines.second, LEFT.lines.height)));
    } else {
      show.push(add(word(`wordTens${t}`, DECADES[t], TENS, LEFT.lines.first, LEFT.lines.height)));
      if (o) show.push(add(word(`wordOnes${o}`, UNITS[o - 1], ONES, LEFT.lines.second, LEFT.lines.height)));
    }

    // Its name in Hindi.
    show.push(add(hindi(n, lines === 1 ? LEFT.hindi.y : LEFT.hindi.under)));

    // The ones, each in its own box.
    for (let i = 1; i <= o; i += 1) for (const part of one(i)) show.push(add(part));

    // The one just counted: the last ball, or the tray that has just made a round number.
    shows.set(n, { show, highlight: o ? `one${o}` : `ten${t}` });
  }
  return { objects: [...objects.values()], shows };
}

/* ------------------------------------------------------------ one to 20 -- */

/** One to ten as math-nur-numbers-1-10 lays them out: number, word, Hindi, and that many things in lit boxes. */
function oneToTen() {
  const objects = [];
  const shows = new Map();

  THINGS.forEach(({ id, model, colour, tilt }, index) => {
    const n = index + 1;
    const size = library[model];
    if (!size) throw new Error(`${model} is not in the library`);

    // A tipped thing is as tall as its depth stood up, and is lifted by the part the tip swings below where it stood.
    let { width, height, depth } = size;
    let lift = 0;
    if (tilt) {
      const a = (tilt * Math.PI) / 180;
      [height, depth, lift] = [
        size.depth * Math.sin(a) + size.height * Math.cos(a),
        size.depth * Math.cos(a) + size.height * Math.sin(a),
        (size.depth / 2) * Math.sin(a),
      ];
    }
    const scale = Math.floor(Math.min(FIT.width / width, FIT.height / height, FIT.depth / depth) * 20) / 20;

    const show = [`num${n}`, `word${n}`, `hindi${n}`];
    objects.push({
      id: `num${n}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: String(n), height: 1.1, depth: 0.26, drop: 3, color: colour, shadow: false },
      position: at(LEFT.number.x, LEFT.number.y, LEFT.number.z),
    });
    objects.push({
      id: `word${n}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: n === 10 ? 'TEN' : UNITS[index], height: 0.34, depth: 0.1, drop: 3, color: colour, float: false, shadow: false, spacing: SPACING },
      position: at(LEFT.word.x, LEFT.word.y, LEFT.word.z),
    });
    objects.push(hindi(n));

    let last = null;
    for (let i = 1; i <= n; i += 1) {
      const box = plan.box(i);
      last = n === 1 ? id : `${id}${i}`;
      const thing = {
        id: last, model,
        position: `${n3(box.x)} ${n3(box.y + lift * scale)} ${n3(BOARD_Z + 0.33)}`,
        scale: at(scale, scale, scale),
        arrive: { how: 'fall', from: 0.45, duration: 0.7 },
        ring: Math.round(Math.min(0.31, (size.width * scale) / 2 + 0.02) * 100) / 100,
      };
      if (tilt) thing.rotation = `${tilt} 0 0`;
      objects.push(thing);
      objects.push({
        id: `box${n}_${i}`, build: 'countlit', contact: false, castShadow: false,
        params: { n: i, color: colour },
        position: at(box.x, box.mid, BOARD_Z + 0.012),
        arrive: 'pop',
      });
      show.push(last, `box${n}_${i}`);
    }
    shows.set(n, { show, highlight: last });
  });
  return { objects, shows };
}

/* --------------------------------------------------------------- writing -- */

/** What a step says, read from its English: one number ("21."), five of them ("21 to 25."), or the lesson's opening line. */
function said(step) {
  const text = step.script.en.trim();
  let m = text.match(/^(\d+)\.$/);
  if (m) return { number: Number(m[1]) };
  m = text.match(/^(\d+) to (\d+)\.$/);
  if (m) return { from: Number(m[1]), upto: Number(m[2]) };
  return { opening: true };
}

/**
 * Counting from 21 runs on, one lesson into the next, and ends in the touch
 * game. 1 to 20 stands by itself and stops at 20: the owner asked for the counting
 * land to go that far and no further (17 December 2026). The two longer
 * lessons are still there to be opened on their own.
 */
const RUNS_ON = {
  'math-nur-count-21-50': 'math-nur-count-51-100',
  'math-nur-count-51-100': 'math-nur-count-check',
};

async function write(id, make) {
  const file = lessonFile(id);
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  const { objects, steps, ...rest } = make(old);
  if (steps.length !== old.steps.length) throw new Error(`${id} has ${old.steps.length} steps; this lays out ${steps.length}`);
  steps.forEach((step, i) => {
    for (const key of ['script', 'audio', 'duration']) {
      if (JSON.stringify(step[key]) !== JSON.stringify(old.steps[i][key])) throw new Error(`${id} step ${i + 1}: ${key} changed`);
    }
    const known = new Set(objects.map((object) => object.id));
    for (const shown of [...(step.show ?? []), step.highlight, step.answer].flat().filter(Boolean)) {
      if (!known.has(shown)) throw new Error(`${id} step ${i + 1} shows ${shown}, which is not placed`);
    }
  });
  const lesson = { id: old.id, ...rest, stage: 'numberland', objects, steps };
  if (RUNS_ON[id]) lesson.next = RUNS_ON[id];
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}

/** A step as it stands, with a new show-list and ring; the old table's running tally card is gone. */
function laid(step, { show, highlight }) {
  const { show: _show, highlight: _highlight, tally: _tally, ...kept } = step;
  const out = { show, ...kept };
  if (highlight) out.highlight = highlight;
  return out;
}

// 1 to 20: one to ten as the child already knows them, then a tray of ten and the ones beside it.
await write('math-nur-count-1-20', (old) => {
  const low = oneToTen();
  const high = tensAndOnes([11, 12, 13, 14, 15, 16, 17, 18, 19, 20], { lines: 1 });
  const steps = old.steps.map((step) => {
    const { number: n } = said(step);
    if (!n) throw new Error(`math-nur-count-1-20: "${step.script.en}" is not a number`);
    return laid(step, (n <= 10 ? low : high).shows.get(n));
  });
  return {
    template: 'count',
    notes:
      'Counting from 1 to 20 on the counting board in number land. One to ten are as math-nur-numbers-1-10 shows them: that many real things in the ten boxes, each box lit with its number. ' +
      'From eleven on the ten is not counted again: it stands as one tray of ten balls in the first place of a rack over the board, marked 10, and only the ones are counted, a tennis ball a box. ' +
      'The number on the left is then two digits in two colours, blue for the tens and red for the ones, the colours of the tray and of the lit boxes. Twenty is two trays and no ones. ' +
      'Laid out by tools/build/counting.js, which keeps every step\'s words, clip and length (math-nur-numbers-1-10 plays these clips): change the layout there.',
    budget: {
      triangles: 230000,
      drawCalls: 150,
      why:
        'Every thing for all twenty numbers is placed (55 things for one to ten, nine balls for the ones after it), but a step shows one number and at most its ten things; ' +
        'the checker counts them all at once, and twice over because the land has sun shadows.',
    },
    objects: [...low.objects, ...high.objects],
    steps,
  };
});

/** 21 to 50, and 51 to 100: the lesson's opening line, then five numbers at a time on tiles and each of the five as tens and ones. */
function decades(id, about) {
  return write(id, (old) => {
    const kinds = old.steps.map(said);
    const numbers = kinds.filter((kind) => kind.number).map((kind) => kind.number);
    const first = Math.min(...numbers);
    const last = Math.max(...numbers);
    const counted = tensAndOnes(numbers, { lines: 2 });

    // The tiles, and the range written on the left: the first number over the last, with TO between.
    const extra = new Map();
    const add = (object) => { if (!extra.has(object.id)) extra.set(object.id, object); return object.id; };
    const range = (from, upto) => [
      add(number(`from${from}`, String(from), WHOLE, LEFT.range.x, LEFT.range.from, LEFT.range.height, LEFT.range.z)),
      add({ ...word('to', 'TO', WHOLE, LEFT.range.to, LEFT.range.word), position: at(LEFT.range.x, LEFT.range.to, LEFT.range.z) }),
      add(number(`upto${upto}`, String(upto), WHOLE, LEFT.range.x, LEFT.range.upto, LEFT.range.height, LEFT.range.z)),
    ];
    const tileFor = (n) => add(tile(`tile${n}`, n, boxOf(n), TILE_COLOURS[boxOf(n) - 1], n > 99 ? { width: 0.84, height: 0.72 } : undefined));

    const steps = old.steps.map((step, i) => {
      const kind = kinds[i];
      if (kind.number) return laid(step, counted.shows.get(kind.number));
      if (kind.opening) {
        // "Now let us count from twenty-one to fifty.": the empty rack, the range, and the first and last tile in the first and last box.
        return laid(step, { show: [add(RACK), ...range(first, last), tileFor(first), tileFor(last)] });
      }
      // "21 to 25.": the tens there are already, and the five numbers as tiles in their boxes.
      const tiles = [];
      for (let n = kind.from; n <= kind.upto; n += 1) tiles.push(tileFor(n));
      const tens = [];
      for (let t = 1; t <= Math.floor(kind.from / 10); t += 1) tens.push(`ten${t}`);
      return laid(step, { show: [add(RACK), ...tens, ...range(kind.from, kind.upto), ...tiles] });
    });

    const placed = new Map([...counted.objects, ...extra.values()].map((object) => [object.id, object]));
    return {
      template: 'identify',
      notes:
        `Counting from ${first} to ${last} on the counting board in number land, as tens and ones. ${about} ` +
        'Each ten is a tray of ten balls in its own place on a rack over the board, with the count so far written on it (10, 20, 30 …); the ones are tennis balls in the board\'s boxes, each box lit with its number. ' +
        'The number on the left is two digits in two colours, blue for the tens and red for the ones, and its name is written the same way (the tens word in blue over the ones word in red), with its Hindi name on a card under it. ' +
        'A step that names five numbers ("21 to 25.") stands them in the boxes as number tiles, each in the box of its ones. ' +
        'Laid out by tools/build/counting.js, which keeps every step\'s words, clip and length: change the layout there.',
      objects: [...placed.values()],
      steps,
    };
  });
}

await decades('math-nur-count-21-50', 'Twenty-one is two trays and one ball; thirty is three trays and no ball.');
await decades('math-nur-count-51-100', 'Fifty-one is five trays and one ball; a hundred is ten trays, the rack full, and no ball.');

// The check: four number tiles in four boxes, and the child touches the one the voice asks for.
await write('math-nur-count-check', (old) => {
  const BOXES = [2, 4, 7, 9];
  const COLOURS = ['#1557d6', '#d6156f', '#0f8a32', '#e25a00'];
  const objects = [
    // What is being asked, until it is found.
    {
      id: 'ask', build: 'glyph', contact: false, castShadow: false,
      params: { char: '?', height: 1.5, ink: '#ffffff', card: WHOLE },
      position: at(LEFT.number.x - 0.04, plan.sill + 0.78, BOARD_Z + 0.16),
    },
  ];
  const steps = old.steps.map((step) => {
    // The numbers on offer, as the lesson lists them (without the question mark this adds, so it can be run again).
    const offered = step.show.filter((id) => id !== 'ask');
    if (offered.length !== BOXES.length) throw new Error(`math-nur-count-check: a step offers ${offered.length} numbers; the layout has ${BOXES.length} boxes`);
    offered.forEach((id, i) => {
      const text = id.match(/n(\d+)$/)?.[1];
      if (!text) throw new Error(`math-nur-count-check: ${id} names no number`);
      objects.push({ ...tile(id, text, BOXES[i], COLOURS[i], { width: 0.84, height: 0.86 }), arrive: undefined });
    });
    // The question mark is in every step: the checker wants each thing named by a step, and it must not come and go.
    return { ...step, show: [...offered, 'ask'] };
  });
  return {
    template: 'sort',
    notes:
      'A check on the numbers to a hundred, on the counting board in number land. Each step stands four number tiles in four boxes of the board and the voice asks for one of them ("Where is 7? Touch it."); ' +
      'the child touches a tile, the right one is ringed and a wrong one only flashes. A big question mark hangs where the number is in the counting lessons. ' +
      'Laid out by tools/build/counting.js, which keeps every step\'s words, clip, answer and length: change the layout there.',
    objects: objects.map(({ arrive, ...object }) => (arrive ? { ...object, arrive } : object)),
    steps,
  };
});
