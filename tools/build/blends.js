#!/usr/bin/env node
/**
 * Lay the blends lesson out: two letters glide together and are said as one.
 *
 *   node tools/build/blends.js    writes app/stages/blendmanch.json
 *                                 and app/lessons/eng-ukg-blends.json
 *
 * A plain warm page, and on it one low long stage, round at its ends. A blend
 * is one step, in three beats, to the voice's "B and L say bluh. Bluh, block.
 * Block!":
 *
 *   "B and L"        two big lower-case letters stand apart on the stage,
 *                    each in its own colour, and each hops as it is named
 *   "say bluh"       the two glide to each other until they touch, give a
 *                    little, shine, and jump once as one
 *   "Bluh, block."   the pair goes up, smaller, the rest of the word slides
 *                    in after it in a quiet slate, its Hindi comes under it
 *                    on a card, and the thing itself arrives on the stage
 *                    and does what such a thing does
 *
 * "Hello kids!" first: a b and an l with faces, arms and feet run in and
 * wave, run to each other and hold hands, and stand close as one pair; then
 * the nine things pop up small along the front of the stage. The goodbye: the
 * nine things in three rows of three, each with its word, each coming forward
 * as the voice names it.
 *
 * ## What it was, and why it changed
 *
 * It was at a village pond by a railway line: mud houses, a neem, a shrine,
 * a cot, and the word in capitals hung in the sky over it all. The thing
 * named was a small real-looking model somewhere on the bare earth (the frog
 * was a few pixels of green by the pond, the train a far strip behind it),
 * and the eye went to the houses and the tree. Here there is nothing but the
 * letters, the stage and the one thing, and they fill the middle of the
 * picture. It is the page the Hindi words of two and three letters are made
 * on (doakshar.js, teenakshar.js), so the word lessons are one family.
 *
 * ## Letters
 *
 * Lower case, as a child reads them in a word: b and l, then bl, then block.
 * A letter keeps one colour wherever it is met (r is green in cr, fr, gr and
 * tr), and the rest of a word is slate, so the blend is what the eye takes.
 * Letters with a tail (g, p) stand on it; the other letter of the pair is
 * then on the same line of writing, as it is in a book.
 *
 * All the moving is app/src/builders/blendmel.js; this file says where
 * everything is and when, and hands it the plan.
 *
 * The lesson's words are written HERE, in English and Hindi; Marathi and
 * Odia come from raw/translations/. A clip is named after its step
 * (eng-ukg-blends-s04.mp3), so the sentences and their order are the ones
 * that were recorded.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-blends';
const STAGE = 'blendmanch';

const round = (v, places = 3) => Number(v.toFixed(places));
const degrees = (rad) => rad * 180 / Math.PI;

/* ------------------------------------------------------------- layout -- */

/** Where the child's eyes are. */
const EYE = { x: 0, y: 1.25, z: 0 };

/** The one colour of the page, and the round of paler page behind the stage. */
const PAGE = '#ffeccd', LIGHT = '#fff7e6';

/**
 * The stage: low and long, round at its ends, its middle 2.6 m in front of
 * the child. `wide` and `deep` are half its width and half its depth. Its top
 * is as low as it can be with its front edge still over the caption bar of
 * the teacher's flat screen.
 */
const MANCH = { z: -2.6, top: 0.42, wide: 1.78, deep: 0.88, colours: { top: '#ffd28a', side: '#eda85c', rim: '#fff6e2', band: '#3a8fd6' } };

/**
 * The letters. `em` is the size of the type in metres: a b or an l is 0.76
 * of it tall, a c or an r 0.55, and a g or a p hangs 0.24 of it below the
 * line. The two letters of a blend stand on the stage, `gap` ems of clear
 * stage between them; touching, there is `tight` between their outlines,
 * which is their rounded edges meeting.
 */
const BIG = { em: 1.85, gap: 0.3, tight: 0.034, lift: 0.03 };
/** The word, up over the thing: its size, and the height of the line it is written on. */
const WORD = { em: 0.52, base: 2.01, track: 0.03 };
/** Its Hindi, on a card under it. */
const CARD = { high: 0.19, y: 1.76 };
/** How thick a letter is, as a share of its em: a tile and not a block. */
const DEEP = 0.085;
/** Font units: the em, how tall a letter with a stalk is, and how far a tail hangs. */
const UNITS = 1000, STALK = 765;

/** One colour to a letter, wherever it is met. */
const INK = { b: '#1d5bc9', l: '#ec7200', c: '#d9361e', r: '#1f8f3c', f: '#7b33b0', g: '#cf2270', p: '#008a94', s: '#2b3a9e', n: '#e0522d', t: '#c98a00' };
/** The rest of a word. */
const SLATE = '#3b4a5a';

/**
 * When things happen in a blend step, in seconds from its start. The clips
 * were measured (the pauses in them): in all four languages the first letter
 * is named at about 0.4 s and the second at about 1.0 s; the blend is first
 * said between 1.7 s and 2.4 s; the word between 3.1 s and 3.9 s, and the
 * longest clip ends at 6.2 s.
 */
const TIMES = {
  /** each letter hops as it is named */
  hop: [0.4, 1.0],
  /** the glide, and the going up into the word */
  slide: [1.35, 1.95], rise: [2.5, 3.05],
  /** the rest of the word slides in from here, a letter every `gap`; then the card */
  rest: 3.0, gap: 0.09, card: 3.35,
  /** the thing arrives; the word swells as it is said, and once more for the class to say it */
  thing: 3.3, say: 3.9, again: 7.4,
};

/** How long each kind of step is on show, in milliseconds; a step is never shorter than it was. */
const LENGTH = { hello: 10000, blend: 9500, train: 12000, bye: 11000 };

/**
 * Each blend: the word, the sound as the voice writes it ("bluh": the two
 * letters said together), the word's Hindi, the picture blendmel.js draws,
 * how big it is shown (`size` times as drawn) and how far in front of the
 * word it stands (`front`, metres: nearer is bigger to the eye, and the word
 * is as clear of it as it was).
 */
const BLENDS = [
  { word: 'block', sound: 'bluh', hindi: 'गुटका', means: 'लकड़ी का गुटका', thing: 'block', size: 1.09, front: 0.5 },
  { word: 'crab', sound: 'kruh', hindi: 'केकड़ा', means: 'केकड़ा', thing: 'crab', size: 1.3, front: 0.42 },
  { word: 'flag', sound: 'fluh', hindi: 'झंडा', means: 'झंडा', thing: 'flag', size: 0.99, front: 0.5 },
  { word: 'frog', sound: 'fruh', hindi: 'मेंढक', means: 'मेंढक', thing: 'frog', size: 1.18, front: 0.45 },
  { word: 'grapes', sound: 'gruh', hindi: 'अंगूर', means: 'अंगूर', thing: 'grapes', size: 1.1, front: 0.5 },
  { word: 'plate', sound: 'pluh', hindi: 'थाली', means: 'थाली', thing: 'plate', size: 1.2, front: 0.15 },
  { word: 'snake', sound: 'snuh', hindi: 'साँप', means: 'साँप', thing: 'snake', size: 1.24, front: 0.4 },
  { word: 'stone', sound: 'stuh', hindi: 'पत्थर', means: 'पत्थर', thing: 'stone', size: 1.5, front: 0.25 },
  { word: 'train', sound: 'truh', hindi: 'रेलगाड़ी', means: 'रेलगाड़ी', thing: 'train', size: 1.3, front: 0.3 },
];
for (const b of BLENDS) {
  const [one, two] = b.word.toUpperCase();
  const cap = (text) => `${text[0].toUpperCase()}${text.slice(1)}`;
  b.say = {
    en: `${one} and ${two} say ${b.sound}. ${cap(b.sound)}, ${b.word}. ${cap(b.word)}!`,
    hi: `${one} और ${two} मिलकर — ${b.sound}। ${b.sound}, ${b.word} — ${b.means}!`,
  };
}

const HELLO = {
  en: 'Hello kids! When two letters are said together, they make a blend. Let us hear them!',
  hi: 'नमस्ते बच्चो! जब दो अक्षर एक साथ बोले जाते हैं, तो मिश्रित ध्वनि बनती है। चलो सुनें!',
};
const BYE = {
  en: 'Block, crab, flag, frog, grapes, plate, snake, stone, train. Well done!',
  hi: 'block, crab, flag, frog, grapes, plate, snake, stone, train। शाबाश!',
};

/**
 * The noises the lesson makes itself, each after the voice has done
 * (app/assets/sfx/): the frog croaks, the train's horn sounds as its whistle
 * steams, and hands clap for "Well done!". The lesson plays an object's noise
 * when that object is asked for by name, so the frog, the train and the stars
 * are each an object of the lesson (`blendpart`), drawn and moved by the show.
 */
const PARTS = {
  frog: { draws: 'frog', sound: 'frog.mp3' },
  train: { draws: 'train', sound: 'trainhorn.mp3' },
  cheer: { draws: 'stars', sound: 'clapping.mp3' },
};
/** When, in seconds from the start of its step, each is heard. */
const CALLS = { frog: { frog: TIMES.thing + 3.3 }, train: { train: TIMES.thing + 3.1 } };

/**
 * "Hello kids!": a b and an l, `em` big, with faces, arms and feet. They run
 * in from `from` metres either side to stand `gap.apart` ems apart, and wave.
 * Over `together` they run to each other and hold hands (`gap.hold` between
 * them, which is two arms); at `blend` they close up and are one pair; from
 * `peep` the nine things pop up along the front of the stage, one every
 * `beat`. The times are each language's own (the pauses in each clip):
 * "said together" ends, "they make a blend" begins, "Let us hear them" begins.
 * A thing in the row is no taller than `high` and no wider than `wide`.
 */
const HELLO_SHOW = {
  em: 1.45, lift: 0.03, back: 0.1, from: 1.6, gap: { apart: 0.78, hold: 0.35 },
  times: {
    en: { together: [2.2, 3.3], blend: 4.1, peep: 5.6 },
    hi: { together: [3.2, 4.5], blend: 5.25, peep: 7.3 },
    mr: { together: [2.5, 3.6], blend: 4.35, peep: 6.6 },
    or: { together: [2.8, 4.0], blend: 4.65, peep: 6.3 },
  },
  beat: 0.2, high: 0.3, wide: 0.42, forward: 0.56,
};
/** How wide and how high each picture is at rest, as blendmel.js draws it, in metres. */
const REST = { block: [0.45, 0.95], crab: [1.38, 0.82], flag: [1.06, 1.15], frog: [0.98, 0.84], grapes: [0.92, 1.0], plate: [1.2, 0.76], snake: [1.85, 0.92], stone: [0.8, 0.68], train: [2.3, 0.74] };

/**
 * The goodbye: three rows of three. `cols` and `rows` are where the words
 * are written (the middle of each, and its line); the thing stands `gap`
 * over the line, fitted into `box`. `named` is when the voice says each
 * word, in each language, and `cheer` when it says "Well done!" (measured:
 * the pauses in each clip); `clap` when the clapping begins, after the voice.
 */
const BYE_SHOW = {
  cols: [-1.2, 0, 1.2], rows: [1.85, 1.15, 0.455], gap: 0.21, box: [1.05, 0.41], em: 0.22,
  named: {
    en: [0.37, 0.95, 1.88, 2.57, 3.34, 4.0, 4.46, 5.18, 5.85],
    hi: [0.3, 0.85, 1.52, 2.11, 2.66, 3.37, 3.9, 4.64, 5.31],
    mr: [0.2, 1.02, 1.87, 2.75, 3.54, 4.45, 5.11, 6.01, 7.02],
    or: [0.31, 1.17, 1.94, 2.62, 3.48, 4.39, 4.87, 5.82, 6.67],
  },
  cheer: { en: 7.1, hi: 5.9, mr: 7.6, or: 7.2 },
  clap: { en: 8.5, hi: 6.8, mr: 8.5, or: 7.9 },
};

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the English blends are made on: one warm cream all round, overhead and underfoot, and nothing in it. ' +
    'The lesson stands one low long stage in front of the child; the letters stand and meet on it, and the thing the word names comes onto it. ' +
    'The same page as the Hindi words of two and three letters, with a blue band round the stage. ' +
    'Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/blends.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.35, _comment: 'Low: it is kept only for the shine on the letters, and a bright sky washes their colour out.' },
  sun: {
    position: '-5.5 7.5 6', color: '#fff4e2', intensity: 1.2,
    _comment: 'To the child\'s left, in front of the letters and above them: their faces are in the light, and what stands on the stage throws its shadow to the right and back across the top of the stage.',
  },
  light: { sky: '#fffaf0', ground: '#f6dcb6', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: at(0, 0, MANCH.z), contact: 0.3, contactLift: 0.012, _comment: 'Everything is within a metre or two of the stage, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    // No shadow on the floor: the caption bar hides the floor near by, and a shadow thrown far back shows over the bar as a brown blot.
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#9a6a3a', strength: 0 } },
  ],
};

/* ------------------------------------------------------ the letters -- */

const font = await loadFont();
const tables = await loadTables();

function glyphOf(char) {
  const glyph = font.glyphs[char];
  if (!glyph) throw new Error(`the letter font has no "${char}"`);
  return glyph;
}
/** A letter's outline: its left and right edges and how wide it is, in ems. */
const edges = (char) => { const { box } = glyphOf(char); return { left: box[0] / UNITS, right: box[2] / UNITS, wide: (box[2] - box[0]) / UNITS }; };
/** How far a letter's tail hangs below the line, in ems: nothing for the small overshoot of a round letter. */
const tailOf = (char) => { const low = -glyphOf(char).box[1] / UNITS; return low > 0.05 ? low : 0; };

/** Where the middle of each letter is when their outlines stand `gap` ems clear of each other, the row centred; in ems. */
function row(text, gap) {
  const widths = [...text].map((char) => edges(char).wide);
  const all = widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
  let left = -all / 2;
  return widths.map((w) => { const middle = left + w / 2; left += w + gap; return round(middle, 4); });
}

/** Where the middle of each letter is when the word is set as type is, a little opened out (`track`), the word centred; in ems. And how wide it is. */
function typeset(text, track) {
  let pen = 0, right = 0;
  const middles = [];
  for (const char of text) {
    const { left, right: r } = edges(char);
    middles.push(pen + (left + r) / 2);
    right = pen + r;
    pen += glyphOf(char).advance / UNITS + track;
  }
  const first = edges([...text][0]).left;
  const centre = (first + right) / 2;
  return { at: middles.map((m) => round(m - centre, 4)), wide: right - first };
}

/* ------------------------------------------------------- the checks -- */

/** How far from its middle the stage reaches at `front` metres before its middle. */
const stageHalf = (front) => MANCH.wide * Math.sqrt(Math.max(0, 1 - (front / MANCH.deep) ** 2));
/** The row of the teacher's flat screen (1280 x 720, 437 px to the metre at a metre, eyes level with row 360) a point `high` up and `far` away is drawn on. */
const screenRow = (high, far) => 360 - 437 * (high - EYE.y) / far;

const far = EYE.z - MANCH.z;
// The front edge of the stage has to be over the caption bar, which begins at row 580.
const edgeRow = screenRow(MANCH.top, far - MANCH.deep);
if (edgeRow > 576) throw new Error(`the front edge of the stage is at row ${edgeRow.toFixed(0)} of the flat screen; the caption bar hides everything below 580`);
// The top of the word: 25 degrees above the child's eyes is as far up as a child looks without tipping the head back.
const wordTop = degrees(Math.atan2(WORD.base + WORD.em * STALK / UNITS - EYE.y, far));
if (wordTop > 25.5) throw new Error(`the top of the word is ${wordTop.toFixed(1)} degrees above the child's eyes; 25 is as far up as a child looks`);
// The card is clear of the tail of a g or a p over it.
if (CARD.y + CARD.high / 2 > WORD.base - 0.24 * WORD.em - 0.02) throw new Error('the Hindi card touches the tails of the word over it');
/** The row of the flat screen the card's lower edge is on: nothing on the stage may be drawn above it. */
const cardRow = screenRow(CARD.y - CARD.high / 2, far);

/** How high each picture ever reaches while it does what it does, as blendmel.js draws it, in metres. */
const HIGH = { block: 1.04, crab: 0.86, flag: 1.15, frog: 0.97, grapes: 1.0, plate: 0.8, snake: 0.93, stone: 0.78, train: 0.9 };
let widest = 0, tallest = 0;
const words = BLENDS.map((b) => {
  const chars = [...b.word];
  const set = typeset(b.word, WORD.track);
  const pair = b.word.slice(0, 2);
  const apart = row(pair, BIG.gap), tight = row(pair, BIG.tight);
  const tails = [tailOf(chars[0]), tailOf(chars[1])];
  const tail = Math.max(...tails);
  // The outer edge of the pair standing apart, and of the word, in degrees to the side.
  const reach = Math.max((Math.abs(apart[0]) + edges(chars[0]).wide / 2) * BIG.em, (apart[1] + edges(chars[1]).wide / 2) * BIG.em, set.wide * WORD.em / 2);
  widest = Math.max(widest, degrees(Math.atan2(reach, far)));
  if (reach > MANCH.wide - 0.15) throw new Error(`${b.word}: the letters reach ${reach.toFixed(2)} m from the middle; the stage is ${MANCH.wide} m`);
  // The top of the taller of the two, standing on the stage.
  const top = MANCH.top + BIG.lift + (tail + STALK / UNITS) * BIG.em;
  tallest = Math.max(tallest, degrees(Math.atan2(top - EYE.y, far)));
  // The thing, as high as it ever is, must stay under the card on the flat screen.
  const thingRow = screenRow(MANCH.top + HIGH[b.thing] * b.size, far - b.front);
  if (thingRow < cardRow + 4) throw new Error(`${b.word}: its picture reaches row ${thingRow.toFixed(0)} of the flat screen and the card over it ends at row ${cardRow.toFixed(0)}`);
  if (b.front > MANCH.deep - 0.3) throw new Error(`${b.word}: its picture stands ${b.front} m to the front; the stage is ${MANCH.deep} m deep from its middle`);
  return {
    word: b.word,
    letters: chars.map((char, i) => ({ char, color: i < 2 ? INK[char] : SLATE })),
    apart, tight, set: set.at, tail: round(tail), tails: tails.map((one) => round(one)),
    // Where the two meet, from the middle of the pair, in ems.
    seam: round(tight[0] + edges(chars[0]).wide / 2 + BIG.tight / 2, 4),
    hindi: b.hindi,
    thing: b.thing, size: b.size, front: b.front,
    // Where the stage ends at the thing's depth, in the thing's own metres.
    edge: round((stageHalf(b.front) - 0.06) / b.size),
    ...(CALLS[b.thing] ? { calls: CALLS[b.thing] } : {}),
  };
});
if (widest > 35) throw new Error(`the letters reach ${widest.toFixed(1)} degrees to the side; 35 is as far as a child sees without turning`);
if (tallest > 25.5) throw new Error(`the tallest pair of letters reaches ${tallest.toFixed(1)} degrees above the child's eyes; 25 is as far up as a child looks`);

const gridSide = degrees(Math.atan2(BYE_SHOW.cols[2] + BYE_SHOW.box[0] / 2, far));
const gridTop = degrees(Math.atan2(BYE_SHOW.rows[0] + BYE_SHOW.gap + BYE_SHOW.box[1] - EYE.y, far));
if (gridSide > 35 || gridTop > 27) throw new Error(`the goodbye's rows reach ${gridSide.toFixed(1)} degrees to the side and ${gridTop.toFixed(1)} up`);
if (BYE_SHOW.rows[2] < MANCH.top + 0.02) throw new Error('the lowest row of words is in the stage');
if (BYE_SHOW.rows[0] - BYE_SHOW.rows[1] < BYE_SHOW.gap + BYE_SHOW.box[1] + 0.24 * BYE_SHOW.em + 0.02) throw new Error('a thing of the goodbye would touch the tails of the word over it');
if (BYE_SHOW.gap < STALK / UNITS * BYE_SHOW.em + 0.04) throw new Error('a thing of the goodbye would stand on its own word');
for (const { word } of BLENDS) {
  const wide = typeset(word, WORD.track).wide * BYE_SHOW.em;
  if (wide > BYE_SHOW.cols[2] - BYE_SHOW.cols[1] - 0.12) throw new Error(`"${word}" is ${wide.toFixed(2)} m wide in the goodbye and would touch the word beside it`);
}

/* ------------------------------------------------------ the lesson -- */

const title = { word: 'blends', letters: [...'blends'].map((char, i) => ({ char, color: i < 2 ? INK[char] : SLATE })), set: typeset('blends', WORD.track).at, hindi: 'मिश्रित ध्वनियाँ' };

// The nine things of the hello: a row along the front of the stage, each as big as its place allows, even gaps between them.
const peepReach = stageHalf(HELLO_SHOW.forward) - 0.1;
let peeps = BLENDS.map((b) => Math.min(HELLO_SHOW.high / REST[b.thing][1], HELLO_SHOW.wide / REST[b.thing][0]));
const widthOf = () => BLENDS.reduce((sum, b, n) => sum + REST[b.thing][0] * peeps[n], 0);
if (widthOf() > 2 * peepReach - 8 * 0.05) { const less = (2 * peepReach - 8 * 0.05) / widthOf(); peeps = peeps.map((size) => size * less); }
const peepGap = (2 * peepReach - widthOf()) / 8;
let peepLeft = -peepReach;
const spots = BLENDS.map((b, n) => {
  const wide = REST[b.thing][0] * peeps[n];
  const x = peepLeft + wide / 2;
  peepLeft += wide + peepGap;
  return [round(x), HELLO_SHOW.forward, round(peeps[n])];
});

// Where a face, arms and feet go on the b and the l of the hello, in ems from the middle of each outline.
const stalk = edges('l').wide;
const limbs = [...'bl'].map((char) => {
  const { wide } = edges(char);
  const stem = char === 'b' ? -wide / 2 + stalk / 2 : 0;
  return {
    stem: round(stem), eyes: 0.63, mouth: 0.495,
    arms: char === 'b' ? [[round(-wide / 2 + 0.01), 0.37], [round(wide / 2 - 0.015), 0.27]] : [[round(-stalk / 2 + 0.01), 0.37], [round(stalk / 2 - 0.01), 0.37]],
    feet: char === 'b' ? [round(stem), round(wide / 2 - 0.2)] : [-0.055, 0.055],
  };
});
// The two of the hello, hopping, stay under the card of the lesson's name.
if (MANCH.top + HELLO_SHOW.lift + STALK / UNITS * HELLO_SHOW.em + 0.08 > CARD.y - CARD.high / 2) throw new Error('the letters of the hello reach the card of the name over them');

const plan = {
  at: [0, MANCH.top, MANCH.z],
  stage: { wide: MANCH.wide, deep: MANCH.deep, ...MANCH.colours },
  disc: { radius: 2.8, y: 1.15, back: 1.1, color: LIGHT },
  big: { em: BIG.em, lift: BIG.lift },
  word: { em: WORD.em, base: WORD.base },
  card: CARD,
  deep: DEEP,
  font: 'lib/fonts/NotoSansDevanagari-Regular.ttf',
  times: TIMES,
  parts: Object.fromEntries(Object.entries(PARTS).map(([id, part]) => [id, part.draws])),
  words,
  title,
  hello: {
    ...HELLO_SHOW,
    letters: [...'bl'].map((char) => ({ char, color: INK[char] })),
    apart: row('bl', HELLO_SHOW.gap.apart), hold: row('bl', HELLO_SHOW.gap.hold), tight: row('bl', BIG.tight),
    seam: round(row('bl', BIG.tight)[0] + edges('b').wide / 2 + BIG.tight / 2, 4),
    limbs,
    spots,
  },
  bye: {
    ...BYE_SHOW,
    cells: BYE_SHOW.rows.flatMap((y) => BYE_SHOW.cols.map((x) => [x, y])),
  },
};

const acts = ['hello', ...BLENDS.map((_, n) => `blend:${n}`), 'bye'].join(' ');

const show = { id: 'mel', build: 'blendmel', position: '0 0 0', contact: false, params: { acts, plan: JSON.stringify(plan) } };
/** The frog, the train and the stars: objects of the lesson with a noise each, which the show draws and moves. */
const parts = Object.entries(PARTS).map(([id, part]) => ({ id, build: 'blendpart', position: '0 0 0', contact: false, sound: part.sound }));
/** Everything is there in every step; the show itself takes out what a step needs. */
const all = [show.id, ...parts.map((part) => part.id)];

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

step(HELLO, LENGTH.hello, { show: all });
for (const b of BLENDS) step(b.say, b.thing === 'train' ? LENGTH.train : LENGTH.blend, { show: all });
step(BYE, LENGTH.bye, { show: all });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'UKG English "Blends", made in front of the child on a plain warm page with one low long stage (app/stages/blendmanch.json). ' +
    '"Hello kids!": a b and an l with faces, arms and feet run in and wave, run to each other and hold hands, and then stand close as one pair, under the lesson\'s name; then the nine things pop up small along the front of the stage. ' +
    'Then nine blends, one a step, in three beats to the voice ("B and L say bluh. Bluh, block. Block!"): the two lower-case letters stand apart on the stage, big, each in its own colour, and each hops as it is named; ' +
    'they glide to each other until they touch, give, shine and jump once as one; the pair goes up, smaller, the rest of the word slides in after it in slate, its Hindi comes on a card under it, ' +
    'and the thing itself arrives on the stage and does what such a thing does: blue blocks tumble into a tower, a red crab scuttles in sideways and snaps its claws, a plain pennant runs up its pole and waves, a frog hops in and croaks, ' +
    'a bunch of grapes swings on its vine and drops one grape, a plate slides in spinning and three laddoos land on it, a smiling snake slides in and lifts its head and puts out its tongue, a round grey stone rolls in, rocks, and bumps down in a puff of dust, a toy train puffs in and sounds its horn. ' +
    'The goodbye: the nine things in three rows of three, each with its word under it and its blend in colour; each comes forward as the voice names it (timed for each language), and all jump for "Well done!" as hands clap. ' +
    'The frog croaks and the train sounds its horn after the voice has done. The frog, the train and the stars are objects of their own (blendpart), because the lesson plays a noise by the name of its object; the show draws and moves them. ' +
    'A letter keeps one colour in every word it is in (r is green in crab, frog, grapes and train). Nothing is drawn round anything and nothing points: what is being said is the thing that moves. ' +
    `What each step is is \`acts\` ("${acts}"), played by app/src/builders/blendmel.js. Words, layout, timing and the place all come from tools/build/blends.js: change them there.`,
  objects: [show, ...parts],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${steps.length} steps (letters ${widest.toFixed(1)} deg to the side and ${tallest.toFixed(1)} up, word ${wordTop.toFixed(1)} up, stage edge at row ${edgeRow.toFixed(0)}, card ends at row ${cardRow.toFixed(0)})`);
