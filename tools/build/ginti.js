#!/usr/bin/env node
/**
 * Lay out "गिनती 1 से 20": counting to twenty in Hindi, with flowers that
 * come up and open one by one.
 *
 *   node tools/build/ginti.js     rewrites app/lessons/hin-lkg-ginti-1-20.json
 *                                 and app/stages/phoolkyari.json
 *
 * The sheet's topic is one line: the flowers bloom one by one. So that is
 * all that happens. On one plain page of soft sky there is a terrace of baked
 * earth, close to the child: four long steps, one behind and above the other,
 * with a lip of grass along each and a wall behind the top one; and at its
 * right a block of the same earth with grass on top.
 *
 *   "1."  …  "20."   one more flower pushes up out of the grass and opens as
 *                    the voice comes to its number. As it opens the number
 *                    comes on the block, in its row's colour, and its Hindi
 *                    name (एक, दो, तीन …) on the cream plate on the block's
 *                    front. When a step begins the block is empty: no step
 *                    shows the number before.
 *
 * Five flowers to a step and one kind to a step (pink, marigold, violet,
 * blue), so a full row is five and the child sees 5, 10, 15 and 20 without
 * counting. At five and fifteen the row that has just been filled sways; at
 * ten and at twenty every row dances and a butterfly comes down to the
 * number: never to the flower being counted, which it would hide.
 *
 * "Here are many flowers." is the end: all twenty sway, loose petals come
 * down and six butterflies go up out of the garden.
 *
 * Nothing is pointed at with a ring or an arrow: the newest flower is the
 * one that moves, a little bigger than the rest for a moment, in a warm
 * light.
 *
 * ## The words
 *
 * There is no voice on this machine for a new sentence, so every line is one
 * that was recorded before, word for word, and tools/build/carry-clips.js
 * copies its clip to this lesson's name:
 *
 *   "Hello kids! Flowers bloom on plants. Every flower has its own colour and
 *   its own smell."                       from the flowers lesson: the four
 *                                         kinds, one big flower on each
 *                                         step, open one after another; a
 *                                         butterfly leans in to the first
 *                                         and its scent rises from it
 *   "1." … "20."                          from the counting board (the voice
 *                                         says "Now say, one.")
 *   "Here are many flowers."              from one-and-many: all twenty
 *                                         sway, petals come down and six
 *                                         butterflies go up
 *
 * The garden itself is drawn by the app (app/src/builders/phoolkyari.js) to
 * the plan in app/src/builders/phool-plan.js, which this tool reads too.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { BED, FLOWERS, KINDS, PLATE, STAND } from '../../app/src/builders/phool-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const ID = 'hin-lkg-ginti-1-20';
const STAGE = 'phoolkyari';

/* ------------------------------------------------------------- the page -- */

/** Where the child's eyes are. */
const EYE = { x: 0, y: 1.25, z: 0.2 };
/** The page: one soft sky all round. Baked earth and every colour of flower stand clear of it. */
const PAGE = '#d3eaf9';

/** Noto's cap height, in em: what `letter3d` sizes a letter by. A digit is as tall. */
const CAP = 0.714;

/**
 * The number: how tall, and where it stands, in the grass on top of its stand, a little behind the stand's front
 * edge. It stands to the child's right and further off than the stand's front, so its middle is put where the
 * child SEES it over the middle of the stand, which is a little to the right of the stand's own middle.
 */
const NUMBER = { height: 0.64, y: STAND.tall + 0.03, z: BED.front - 0.1 };
NUMBER.x = STAND.x * ((EYE.z - NUMBER.z) / (EYE.z - BED.front));

/** How long a step lasts, in thousandths of a second. Ten and twenty are held for their dance. */
const LENGTH = { hello: 10000, number: 4500, ten: 7500, twenty: 8500, many: 7500 };

/** When the new flower opens, in seconds into its step: as the voice ("Now say, …") comes to the number. */
const SPROUT = 0.3;
const OPENS = 1.08;
/** The number comes as the flower opens, and its name just after. Before that the stand is empty: never the number before. */
const TURN = OPENS + 0.06;
const NAMED = TURN + 0.08;

/* ------------------------------------------------------------- the words -- */

/** The Hindi name of each number from one to twenty. */
const HINDI = [
  'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस',
  'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस', 'बीस',
];

const SAY = {
  hello: {
    en: 'Hello kids! Flowers bloom on plants. Every flower has its own colour and its own smell.',
    hi: 'नमस्ते बच्चो! फूल पौधों पर खिलते हैं। हर फूल का अपना रंग और अपनी ख़ुशबू होती है।',
  },
  number: (n) => ({ en: `${n}.`, hi: `${n}।` }),
  many: { en: 'Here are many flowers.', hi: 'ये बहुत सारे फूल हैं।' },
};

/* ------------------------------------------------------------- the tools -- */

const font = await loadFont();
const tables = await loadTables();
const r3 = (v) => Number(v.toFixed(3));
/** Long after any step has ended. */
const ALWAYS = 120;
/** As good as not there: a thing that has not come yet. */
const TINY = 0.0001;

/**
 * A number written `height` tall: how wide its ink is, and how far each of its digits is from its middle (to the
 * right is more), all in metres.
 */
function inked(text, height) {
  const em = height / CAP / font.unitsPerEm;
  let pen = 0, low = Infinity, high = -Infinity;
  const middles = [];
  for (const char of text) {
    const glyph = font.glyphs[char];
    if (!glyph) throw new Error(`the letter font has no "${char}"`);
    low = Math.min(low, pen + glyph.box[0]);
    high = Math.max(high, pen + glyph.box[2]);
    middles.push(pen + (glyph.box[0] + glyph.box[2]) / 2);
    pen += glyph.advance;
  }
  return { wide: (high - low) * em, digits: middles.map((one) => (one - (low + high) / 2) * em) };
}

/** A place on a path. */
const key = (t, [x, y, z], more = {}) => ({ t: r3(t), at: [r3(x), r3(y), r3(z)], yaw: 0, stop: true, ...more });

/** There all through its step. */
const stays = (place) => [key(0, place, { size: 1 }), key(ALWAYS, place, { size: 1 })];
/** Not there until second `t`; then it grows, a little too big, and settles. */
const comes = (place, t) => [
  key(0, place, { size: TINY }), key(Math.max(0.05, t), place, { size: TINY }),
  key(t + 0.22, place, { size: 1.14 }), key(t + 0.4, place, { size: 1 }), key(ALWAYS, place, { size: 1 }),
];

/** The colour a number is written in: its row's. */
const colourOf = (n) => KINDS[Math.floor((n - 1) / BED.per)].number;

/** A number in solid digits on the stand. */
const digits = (id, text, color, way, height = NUMBER.height, x = NUMBER.x) => {
  const place = [x, NUMBER.y, NUMBER.z];
  return {
    id, build: 'letter3d', contact: false,
    params: { char: text, height, depth: r3(Math.max(0.05, height * 0.17)), color, float: false, drop: 0, shadow: false },
    position: at(...place),
    perform: { exact: true, path: way(place) },
  };
};

/** Where a butterfly sits on a number: on the top of digit `which` (0 is the first). */
const perchOn = (text, which) => {
  const { digits: middles } = inked(text, NUMBER.height);
  return [r3(NUMBER.x + middles[which]), r3(NUMBER.y + NUMBER.height * 1.015 + 0.07), r3(NUMBER.z + 0.085)];
};

const ids = (placed) => placed.map((one) => one.id);

/* ------------------------------------------------------------ the lesson -- */

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => '{}'));
const { steps, add: step } = stepsFor(ID, tables, old);
const objects = [];

/** What each step leaves open and which steps dance: for the garden. The name on each step and when it comes: for the plate. */
const counts = [];
const cheers = [];
const perches = [];
const rows = [];
const party = [];
const names = [];
const named = [];

// "Hello kids! Flowers bloom on plants. Every flower has its own colour and its own smell.": the four kinds, one
// big flower on each step of the terrace, open one after another; then a butterfly leans in to the first and its
// scent rises from it (the garden does all of that on this step). On the stand, 1 2 3 in three of the colours,
// over the word गिनती.
const titleTall = 0.4;
const titleGap = 0.31;
const title = [1, 2, 3].map((n, i) => digits(`title${n}`, String(n), KINDS[i].number, (place) => comes(place, 0.5 + i * 0.45), titleTall, NUMBER.x + (i - 1) * titleGap));
objects.push(...title);
counts.push(0);
names.push('गिनती');
named.push(1.9);
step(SAY.hello, LENGTH.hello, { show: ['garden', 'plate', ...ids(title)] });

// One to twenty: one more flower each. The stand is empty when the step begins; the number comes as its flower
// opens. No step shows the number before.
for (let n = 1; n <= FLOWERS; n += 1) {
  const text = String(n);
  if (inked(text, NUMBER.height).wide > STAND.wide - 0.03) throw new Error(`${text} is wider than its stand`);
  const number = digits(`num${n}`, text, colourOf(n), (place) => comes(place, TURN));
  objects.push(number);
  counts.push(n);
  names.push(HINDI[n - 1]);
  named.push(r3(NAMED));
  const length = n === FLOWERS ? LENGTH.twenty : n === 10 ? LENGTH.ten : LENGTH.number;
  const here = steps.length + 1;
  if (n === 10 || n === FLOWERS) {
    // The rows dance, and a butterfly comes to the number: to its last digit, and at twenty another to its first.
    cheers.push(here);
    // The last number of each perch is the way it comes: 1 from the right, 0 from straight overhead. Never over the flowers.
    perches.push(here, ...perchOn(text, text.length - 1), 1);
    if (n === FLOWERS) perches.push(here, ...perchOn(text, 0), 0);
  } else if (n % BED.per === 0) rows.push(here);
  step(SAY.number(n), length, { show: ['garden', 'plate', number.id] });
}

// "Here are many flowers.": every flower sways, loose petals come down, six butterflies go up, and twenty stays written.
const last = digits('numMany', String(FLOWERS), colourOf(FLOWERS), stays);
objects.push(last);
counts.push(FLOWERS);
names.push(HINDI[FLOWERS - 1]);
named.push(0);
party.push(steps.length + 1);
step(SAY.many, LENGTH.many, { show: ['garden', 'plate', last.id] });

// The garden and the name plate: there on every step. Each reads the step to know what to show.
objects.unshift(
  {
    id: 'garden', build: 'countblooms', contact: false, castShadow: false,
    params: { counts, lengths: steps.map((one) => one.duration / 1000), cheers, perches, rows, party, intro: [1], sprout: SPROUT, open: OPENS },
    position: at(0, 0, 0),
  },
  {
    id: 'plate', build: 'nameplate', contact: false, castShadow: false,
    params: { names, from: named, wide: PLATE.wide, tall: PLATE.tall, em: PLATE.em },
    position: at(PLATE.x, PLATE.y, PLATE.z),
  },
);

const stage = {
  id: STAGE,
  _comment:
    'The page Hindi counting to twenty is taught on (tools/build/ginti.js): one soft sky all round, overhead and underfoot. ' +
    'On it, close to the child, a terrace of baked earth: four long steps one behind and above the other with a lip of grass along each, where the flowers come up, ' +
    'a wall behind the top step, and at its right a block of the same earth the number stands on. ' +
    'Written by tools/build/ginti.js to the plan in app/src/builders/phool-plan.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-4 9 9', color: '#fff4e2', intensity: 2.0,
    _comment: 'To the left of the child and behind them: the faces of the flowers and the front of the number are in the light.',
  },
  light: { sky: '#f7fbff', ground: '#f3d9c4', intensity: 0.4 },
  shadows: true,
  shadow: {
    extent: 9, mapSize: 2048, centre: at(0.3, 0, BED.front - 0.5), contact: 0.3, contactLift: 0.012,
    _comment: 'The garden is drawn without shadows: thin petals shadowing one another are blotches, not shade.',
  },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3f6688', strength: 0.35 } },
    { build: 'phoolterrace', position: '0 0 0', contact: false, castShadow: false },
  ],
};

const lesson = {
  id: ID,
  template: 'identify',
  stage: STAGE,
  notes:
    'Counting to twenty in Hindi with flowers that bloom one by one (sheet topic 118, "गिनती 1 से 20"), on a plain page of one soft sky (app/stages/phoolkyari.json). ' +
    'A terrace of baked earth stands close to the child: four long steps with a lip of grass along each, a wall behind the top step, and at its right a block the number stands on. ' +
    '"Hello kids! Flowers bloom on plants…" first: the four kinds, one big flower on each step, open one after another; then a butterfly leans in to the first and its scent rises from it. 1 2 3 stand on the block over the word गिनती. ' +
    'Then one step to a number: one more flower pushes up out of the grass and opens as the voice comes to its number; as it opens the number comes on the block in its row\'s colour and its Hindi name (एक, दो, तीन …) on the cream plate under it. ' +
    'The block is empty when a step begins: no step shows the number before. Every name is written at one size on one line (the same headline), by the nameplate. ' +
    'Five flowers to a step and one kind to a step (pink, marigold, violet, blue): a full row is five. At five and fifteen the row just filled sways; at ten and at twenty every row dances and a butterfly comes to the number, never to the flower being counted. ' +
    '"Here are many flowers." last: every flower sways, loose petals come down and six butterflies go up. No ring and no arrow: the newest flower is the one that moves, in a warm light. ' +
    'There is no voice for a new sentence, so every line is one recorded for another lesson (the counting board\'s "1." to "20.", the flowers lesson\'s hello, one-and-many\'s "many flowers"), carried here by tools/build/carry-clips.js. ' +
    'The garden is drawn by app/src/builders/phoolkyari.js to the plan in phool-plan.js. Words and layout come from tools/build/ginti.js: change them there.',
  objects,
  steps,
};

const stagePath = stageFile(STAGE);
await fs.writeFile(stagePath, `${JSON.stringify(stage, null, 2)}\n`);
console.log(`${path.relative(ROOT, stagePath)}: the page`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
