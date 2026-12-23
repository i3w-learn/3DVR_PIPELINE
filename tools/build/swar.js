#!/usr/bin/env node
/**
 * Lay the Hindi vowels lesson (स्वर) out on its own plain page.
 *
 *   node tools/build/swar.js     rewrites app/lessons/hin-ukg-swar.json
 *                                and app/stages/swarstudio.json
 *
 * The lesson is the vowels and their pictures, matched: अ with a
 * pomegranate, आ with a mango … A child has to see three things and nothing
 * else: the letter, the thing, and that the two belong together. So the page
 * is one warm colour all round with one low white table on it, close to the
 * child, and everything happens on that table:
 *
 *   "This is अ, said “a”. Say it with me."   the letter alone, as big as a
 *                                             child, in the middle of the table
 *   "अ for अनार — a pomegranate."             the letter makes room, the
 *                                             pomegranate hops along the table
 *                                             to it, the two swell together,
 *                                             and the word अनार comes up on
 *                                             the front of the table under
 *                                             them, its अ in the letter's
 *                                             own colour
 *
 * "Now look at these vowels." comes twice, as it always did: before अ–ऊ and
 * before ऋ–औ. Each time the vowels it is about come up one after another in
 * a tidy grid over the table, each in the colour it will have on its own,
 * with what they are (स्वर) written on the front of the table.
 *
 * Nothing is pointed at with a ring or an arrow. The letter being taught has
 * a glow behind it (`letter3d` answers a highlight with its halo), and the
 * pair is shown to be a pair by coming together and growing together.
 *
 * It was taught on the letter beach, the letter three metres up and seven
 * metres off and the thing a speck on the sand under it; the two were never
 * seen together. The consonants and the matras are still taught there
 * (tools/lib/hindibeach.js, which this tool takes its colours and its
 * sentences from).
 *
 * The words are written HERE, in English and Hindi, and are what the lesson
 * has always said, in the same order: every clip still belongs to its step
 * and no step is shorter than it was. Marathi and Odia come from
 * raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { colourAt, forLine } from '../lib/hindibeach.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const ID = 'hin-ukg-swar';
const NEXT = 'hin-ukg-vyanjan';
const STAGE = 'swarstudio';

/** How long a step lasts, in thousandths of a second, before a clip's own length is known. */
const LENGTH = { hello: 7000, look: 6000, letter: 5500, thing: 5500 };

/* ------------------------------------------------------------- the page -- */

/** Where the child's eyes are. */
const EYE = { x: 0, y: 1.25, z: 0.2 };

/** The page: one soft apricot all round. Every colour of letter and the white table stand out from it. */
const PAGE = '#ffe3c4';
/** The table. */
const WHITE = '#fffaf3';
/** What a word is written in, but for its first letter. */
const INK = '#2b2f3a';

/**
 * The table: a low white oval, near enough that what stands on it is big.
 * Low, so that the letter over it is still at a height a child looks at
 * without tipping their head back; as high as a child's hip, so that the
 * word on its front is not down by their feet (and not under the teacher's
 * caption bar, which covers the floor this close to the child).
 */
const TABLE = { top: 0.65, z: -2.5, wide: 2.15, deep: 0.62 };
/** The front of the table, where the word is written: this tall a line, this far up. */
const PLATE = { tall: 0.4, foot: 0.225, z: TABLE.z + TABLE.deep + 0.015 };

/** Noto's cap height, in em: what `letter3d` sizes a letter by. */
const CAP = 0.714;
/** Where a Hindi letter's top line is, where the highest mark over it ends and where the longest tail ends, in em. */
const TOP_LINE = 0.632;
const MARK = 0.896;
const TAIL = 0.161;

/** The one letter being taught: how tall, how thick, how far off. */
const BIG = { height: 1.25, depth: 0.15, z: TABLE.z + 0.05 };
const perEm = (height) => height / CAP;
/** The line the big letter is written on: its longest tail clears the table. */
const BIG_FEET = Number((TABLE.top + TAIL * perEm(BIG.height) + 0.07).toFixed(3));

/** The room between the letter and its thing. */
const PAIR = { gap: 0.3 };

/* ------------------------------------------------------------ the vowels -- */

/**
 * The eleven vowels, in the order the lesson always taught them, with the
 * sound the English line gives each and the one thing that comes for it.
 *
 * The words are the ones a Hindi primer gives: अ से अनार, आ से आम, इ से
 * इमली … A thing is as big as its letter (`tall` or `wide`, in metres),
 * which for a fruit is many times life size and for a person less than life
 * size: here they are pictures, and each is as big as the others.
 *
 *   pitch, yaw   how it is turned to show its best side
 *   posed        for a figure that sits: how wide it is as it sits, as a
 *                part of the height it was measured at standing
 *   back         how far behind the letter it stands, in metres: for a
 *                thing that is deep from front to back
 *   walks        it does not hop along the table: it comes smoothly
 *   flies        it comes down out of the air
 *   sound        its own noise, made once the voice has named it
 */
const VOWELS = [
  { char: 'अ', sound: 'a', word: 'अनार', english: 'a pomegranate', thing: { model: 'realpomegranate', tall: 1.0, yaw: 90 } },
  { char: 'आ', sound: 'aa', word: 'आम', english: 'a mango', thing: { model: 'realmango', wide: 1.15 } },
  // A bunch of tamarind pods, built by tools/build/imli.py (nobody has made a free one). It lies flat: tipped up to face the child.
  { char: 'इ', sound: 'i', word: 'इमली', english: 'tamarind', thing: { model: 'realimli', wide: 1.2, pitch: 68 } },
  // Three cut canes with their leaves, drawn by the app (app/src/builders/canes.js): the downloaded plant is a thin stalk with a tuft, and at this size it is a little palm tree.
  { char: 'ई', sound: 'ee', word: 'ईख', english: 'sugarcane', thing: { build: 'sugarcane', tall: 1.45, wide: 0.7 } },
  { char: 'उ', sound: 'u', word: 'उल्लू', english: 'an owl', thing: { model: 'realowl', tall: 1.2, flies: true, sound: 'owl.mp3' } },
  { char: 'ऊ', sound: 'oo', word: 'ऊन', english: 'wool', thing: { model: 'realyarn', tall: 0.95 } },
  // The sage sits. He is the downloaded one painted again (tools/build/sadhu.js): saffron, brown and a white beard.
  { char: 'ऋ', sound: 'ri', word: 'ऋषि', english: 'a sage', thing: { model: 'realsadhu', tall: 2.2, posed: { wide: 0.5 }, yaw: -32, back: 0.42, clip: 'mixamo.com', walks: true } },
  // The number one, solid, in a colour that is not its letter's.
  { char: 'ए', sound: 'e', word: 'एक', english: 'one', thing: { digit: '1', tall: 1.1, color: '#1557d6' } },
  { char: 'ऐ', sound: 'ai', word: 'ऐनक', english: 'glasses', thing: { model: 'realglasses', wide: 1.08, yaw: -90, back: 0.14 } },
  // The stone mortar grain is pounded in.
  { char: 'ओ', sound: 'o', word: 'ओखली', english: 'a mortar', thing: { model: 'realmortar', tall: 1.0 } },
  { char: 'औ', sound: 'au', word: 'औरत', english: 'a woman', thing: { model: 'realsareewoman', tall: 1.58, walks: true } },
];

/** The two sets the lesson looks at: "Now look at these vowels." comes before each. */
const SETS = [VOWELS.slice(0, 6), VOWELS.slice(6)];

const SAY = {
  hello: { en: 'Hello kids! Let us learn the Hindi vowels.', hi: 'नमस्ते बच्चो! चलो, हिंदी के स्वर सीखें।' },
  look: { en: 'Now look at these vowels.', hi: 'अब ये स्वर देखो।' },
  letter: (v) => ({ en: `This is ${v.char}, said “${v.sound}”. Say it with me.`, hi: `यह ${v.char} है। बोलो — ${v.char}।` }),
};

/* ------------------------------------------------------------- the tools -- */

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const r3 = (v) => Number(v.toFixed(3));
/** Long after any step has ended. */
const ALWAYS = 120;
/** As good as not there: a thing that has not come yet. (A thousandth is not small enough: a letter that size is still a dot on the page.) */
const TINY = 0.0001;

/** How wide a letter's ink is, in metres, written `height` tall. */
function inkWide(char, height) {
  const glyph = font.glyphs[char];
  if (!glyph) throw new Error(`the letter font has no "${char}"`);
  return ((glyph.box[2] - glyph.box[0]) / font.unitsPerEm) * perEm(height);
}

/** A place on a path. */
const key = (t, [x, y, z], more = {}) => ({ t: r3(t), at: [r3(x), r3(y), r3(z)], yaw: 0, stop: true, ...more });

/**
 * A letter (or a word) in solid letters, its middle at `x`, the line it is
 * written on at `y`, square to the way the child faces. It does not bob or
 * sway: what it does is written in its `path`.
 */
const letters = (id, text, [x, y, z], height, color, path, more = {}) => ({
  id, build: 'letter3d', contact: false,
  params: { char: text, height, depth: r3(Math.max(0.05, height * 0.122)), color, float: false, drop: 0, shadow: false, ...more },
  position: at(x, y, z),
  perform: { exact: true, path },
});

/** There from the first moment, a little small; it grows into its place. */
const grows = (place) => [key(0, place, { size: 0.82 }), key(0.3, place, { size: 1.06 }), key(0.46, place, { size: 1 }), key(ALWAYS, place, { size: 1 })];

/** Not there until second `t`; then it grows, a little too big, and settles. */
const comes = (place, t) => [
  key(0, place, { size: TINY }), key(Math.max(0.05, t), place, { size: TINY }),
  key(t + 0.24, place, { size: 1.12 }), key(t + 0.4, place, { size: 1 }), key(ALWAYS, place, { size: 1 }),
];

/**
 * The Hindi written on the front of the table, coming up at second `t` (it
 * is drawn by the browser, so joined letters come out right). The table is
 * its card. `lead` is the colour of its first letter.
 */
const plate = (id, text, t, lead = INK) => {
  const place = [0, PLATE.foot, PLATE.z];
  return {
    id, build: 'glyph', contact: false, castShadow: false,
    params: { char: text, height: PLATE.tall, bare: true, ink: INK, lead },
    position: at(...place),
    perform: { exact: true, path: comes(place, t) },
  };
};

const ids = (placed) => placed.map((one) => one.id);

/* ------------------------------------------------------------ the pieces -- */

/** The table everything stands on: part of the page, there all through the lesson. */
const table = {
  build: 'podium', contact: false,
  params: { wide: TABLE.wide, deep: TABLE.deep, tall: TABLE.top, color: WHITE },
  position: at(0, 0, TABLE.z),
};

/**
 * The title for "Hello kids!": the English words one over the other on the
 * table, each in one colour, and the Hindi on the front of the table, where
 * every word of the lesson will be.
 */
function title() {
  const tall = 0.56;
  const low = TABLE.top + 0.2;
  const high = low + tall * 1.36;
  return [
    letters('title1', 'HINDI', [0, high, TABLE.z], tall, colourAt(0), grows([0, high, TABLE.z]), { spacing: SPACING }),
    letters('title2', 'VOWELS', [0, low, TABLE.z], tall, colourAt(1), comes([0, low, TABLE.z], 0.3), { spacing: SPACING }),
    plate('titleHindi', 'हिंदी के स्वर', 0.7),
  ];
}

/**
 * A set of vowels for "now look at these": a tidy grid over the table, three
 * to a line, each letter in the middle of its own square and in its own
 * colour, coming up one after another, with what they are (स्वर) written on
 * the front of the table.
 */
function grid(name, set, first) {
  const tall = 0.66;
  const em = perEm(tall);
  const cell = 1.3;
  const lines = [set.slice(0, 3), set.slice(3)];
  // The lower line's tails clear the table. The upper line is as near over it as the two sets allow:
  // over a letter with a mark (ई, ओ, औ) there is never one with a long tail, only ए's short one.
  const low = TABLE.top + TAIL * em + 0.07;
  const high = low + (MARK + 0.094) * em + 0.06;
  const out = [];
  lines.forEach((line, l) => {
    line.forEach((vowel, i) => {
      const n = l * 3 + i;
      const place = [(i - (line.length - 1) / 2) * cell, l ? low : high, TABLE.z];
      out.push(letters(`${name}${n + 1}`, vowel.char, place, tall, colourAt(first + n), n ? comes(place, n * 0.5) : grows(place)));
    });
  });
  // What they are, on the front of the table: स्वर, vowels.
  out.push(plate(`${name}word`, 'स्वर', 0.2));
  return out;
}

/**
 * The thing that comes for a vowel, as big as its letter: the object, how
 * it is turned, how wide it is, how far its foot is lifted off the table
 * and how far behind the letter it stands.
 */
function thingFor(vowel) {
  const spec = vowel.thing;
  const turn = { yaw: spec.yaw ?? 0, ...(spec.pitch ? { pitch: spec.pitch } : {}) };
  const back = spec.back ?? 0;
  if (spec.digit) {
    const params = { char: spec.digit, height: spec.tall, depth: r3(spec.tall * 0.18), color: spec.color, float: false, drop: 0, shadow: false };
    return { object: { build: 'letter3d', contact: false, params }, turn, wide: inkWide(spec.digit, spec.tall), lift: 0.02, back };
  }
  if (spec.build) return { object: { build: spec.build, params: { height: spec.tall } }, turn, wide: spec.wide, lift: 0, back };
  const model = library[spec.model];
  if (!model) throw new Error(`${spec.model} is not in the library`);
  // Turned a quarter round, its depth is what the child sees as its width.
  const across = Math.abs(turn.yaw) === 90 ? model.depth : model.width;
  const size = spec.tall ? spec.tall / model.height : spec.wide / across;
  const tip = ((spec.pitch ?? 0) * Math.PI) / 180;
  // Tipped up to face the child, its near edge swings under what it lies on: lifted by nearly that much (nothing of it is right at its edge).
  const lift = spec.pitch ? (model.depth / 2) * Math.sin(tip) * size * 0.82 : 0;
  const object = { model: spec.model, scale: at(size, size, size) };
  if (spec.clip) { object.clip = spec.clip; object.clipSpeed = 0.8; }
  if (spec.sound) object.sound = spec.sound;
  const wide = spec.posed ? spec.posed.wide * model.height * size : across * size;
  return { object, turn, wide, lift, back };
}

/**
 * One vowel: the letter alone, and then the letter with its thing.
 *
 * Alone, the letter is in the middle of the table, and swells once as the
 * child is asked to say it. With its thing, it begins where it was and
 * moves aside to make room, and the thing, which was waiting at the end of
 * the table, comes along it to the letter in two hops (a person comes
 * smoothly; the owl flies down); when they are side by side the two swell
 * together, once, and the word comes up on the front of the table under
 * them.
 */
function pair(n, vowel) {
  const k = `v${n + 1}`;
  const color = colourAt(n);
  const middle = [0, BIG_FEET, BIG.z];

  const alone = letters(k, vowel.char, middle, BIG.height, color, [
    key(0, middle, { size: 0.82 }), key(0.32, middle, { size: 1.06 }), key(0.5, middle, { size: 1 }),
    key(3.0, middle, { size: 1 }), key(3.35, middle, { size: 1.08 }), key(3.8, middle, { size: 1 }), key(ALWAYS, middle, { size: 1 }),
  ], { depth: BIG.depth });

  const it = thingFor(vowel);
  const letterWide = inkWide(vowel.char, BIG.height);
  const all = letterWide + PAIR.gap + it.wide;
  const letterAt = [r3(-all / 2 + letterWide / 2), BIG_FEET, BIG.z];
  const thingAt = [r3(all / 2 - it.wide / 2), r3(TABLE.top + it.lift), r3(BIG.z + 0.04 - it.back)];

  // When the two are side by side and swell together, and when a thing with a voice of its own uses it (after the sentence).
  const MEET = 1.75;
  const CALLS = 3.9;
  const together = (place, more = {}) => [
    key(MEET, place, { size: 1, ...more }), key(MEET + 0.32, place, { size: 1.09, ...more }), key(MEET + 0.75, place, { size: 1, ...more }), key(ALWAYS, place, { size: 1, ...more }),
  ];

  const beside = letters(`${k}with`, vowel.char, middle, BIG.height, color, [
    key(0, middle, { size: 1 }), key(0.15, middle, { size: 1 }), key(0.9, letterAt, { size: 1 }),
    ...together(letterAt),
  ], { depth: BIG.depth });

  // It waits at the end of the table, a little small, and comes along it.
  const turn = it.turn;
  const from = [TABLE.wide - 0.45, thingAt[1], thingAt[2]];
  const half = [(from[0] + thingAt[0]) / 2, thingAt[1], thingAt[2]];
  let path;
  if (vowel.thing.flies) {
    const up = [from[0] + 0.25, thingAt[1] + 1.05, thingAt[2]];
    path = [
      key(0, up, { size: 0.8, squash: 1, ...turn }), key(0.2, up, { size: 0.8, squash: 1, ...turn }),
      key(1.15, thingAt, { size: 1, squash: 0.9, ...turn }), key(1.35, thingAt, { size: 1, squash: 1, ...turn }),
      ...together(thingAt, { squash: 1, ...turn }),
    ];
  } else if (vowel.thing.walks) {
    path = [
      key(0, from, { size: 0.84, ...turn }), key(0.2, from, { size: 0.84, ...turn }), key(1.3, thingAt, { size: 1, ...turn }),
      ...together(thingAt, turn),
    ];
  } else {
    path = [
      key(0, from, { size: 0.8, squash: 1, ...turn }), key(0.2, from, { size: 0.8, squash: 0.88, arc: 0.24, ...turn }),
      key(0.65, half, { size: 0.9, squash: 0.86, arc: 0.28, ...turn }),
      key(1.15, thingAt, { size: 1, squash: 0.86, ...turn }), key(1.35, thingAt, { size: 1, squash: 1, ...turn }),
      ...together(thingAt, { squash: 1, ...turn }),
    ];
  }
  const what = {
    id: `${k}thing`, ...it.object,
    position: at(...thingAt),
    rotation: at(turn.pitch ?? 0, turn.yaw, 0),
    perform: { exact: true, ...(vowel.thing.walks ? {} : { stretch: 0.1 }), ...(vowel.thing.sound ? { calls: CALLS } : {}), path },
  };

  // The word: on the front of the table, under the two of them.
  const word = plate(`${k}word`, vowel.word, 1.5, color);

  return { alone, beside, what, word };
}

/* ------------------------------------------------------------ the lesson -- */

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(ID, tables, old);
const objects = [];

// "Hello kids!": the title alone, over the table.
const heading = title();
objects.push(...heading);
step(SAY.hello, LENGTH.hello, { show: ids(heading) });

let n = 0;
SETS.forEach((set, s) => {
  const line = grid(`set${s + 1}v`, set, n);
  objects.push(...line);
  step(SAY.look, LENGTH.look, { show: ids(line) });

  for (const vowel of set) {
    const { alone, beside, what, word } = pair(n, vowel);
    objects.push(alone, beside, what, word);
    step(SAY.letter(vowel), LENGTH.letter, { show: [alone.id], highlight: alone.id });
    step(forLine(vowel.char, vowel.word, vowel.english), LENGTH.thing, { show: [beside.id, what.id, word.id], highlight: beside.id });
    n += 1;
  }
});

const stage = {
  id: STAGE,
  _comment:
    'The page the Hindi vowels are taught on (tools/build/swar.js): one soft apricot all round, overhead and underfoot, and on it one low white oval table. ' +
    'The lesson stands a letter and the thing whose name begins with it on the table, and writes the word on its front. ' +
    'It was the letter beach, where the letter hung seven metres off between two palms and its thing was a speck on the sand. ' +
    'Written by tools/build/swar.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-5 9 8', color: '#fff4e2', intensity: 2.1,
    _comment: 'To the left of the child and behind them: the front of every letter is in the light, and its shadow falls back and to the right, onto the table.',
  },
  light: { sky: '#fff7ec', ground: '#ffd2a6', intensity: 0.5 },
  shadows: true,
  shadow: {
    extent: 9, mapSize: 3072, centre: at(0, 0, TABLE.z - 0.4), contact: 0.3, contactLift: 0.012,
    _comment: 'No wider than the table and the floor just behind it: the shadows of the letters are sharp.',
  },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a4a1c', strength: 0.4 } },
    table,
  ],
};

/**
 * A step shows one thing. The check counts everything the lesson will ever
 * show as if it were all there at once, and counts it twice, once for the
 * shadows.
 */
const BUDGET = {
  triangles: 170000,
  why:
    'Each vowel\'s thing is placed once and a step shows one of them beside one letter; the checker counts all of them at once, and again for their shadows (162,844). ' +
    'The most in any one step is the pair of glasses: 26,320.',
};

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  next: NEXT,
  budget: BUDGET,
  notes:
    'The Hindi vowels and their pictures, matched, on a plain page of one soft apricot with one low white oval table on it (app/stages/swarstudio.json). ' +
    '"Hello kids!" first: HINDI VOWELS on the table and हिंदी के स्वर written on its front. "Now look at these vowels." brings a set of them up in a tidy grid (अ–ऊ, then ऋ–औ) over the word स्वर. ' +
    'Then each vowel in two steps: the letter alone in the middle of the table, as big as a child, with a glow behind it ("This is अ"); ' +
    'then it moves aside, the thing whose name begins with it comes along the table to it (fruit hops, the owl flies down, the sage and the woman come smoothly), the two swell together, ' +
    'and its word comes up on the front of the table with its first letter in the vowel\'s colour ("अ for अनार"): अनार, आम, इमली, ईख, उल्लू, ऊन, ऋषि, एक, ऐनक, ओखली, औरत. ' +
    'No ring and no arrow: the pair is shown by coming together. The sugarcane is drawn by the app (three cut canes, app/src/builders/canes.js) and the sage is the downloaded one painted again in saffron (tools/build/sadhu.js). ' +
    'Runs on into the consonants. The words are what the lesson has always said, so every clip is the old one. Words, layout and the page all come from tools/build/swar.js: change them there.',
  objects,
  steps,
};

const stagePath = stageFile(STAGE);
await fs.writeFile(stagePath, `${JSON.stringify(stage, null, 2)}\n`);
console.log(`${path.relative(ROOT, stagePath)}: the page`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
