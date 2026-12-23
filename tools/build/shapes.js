#!/usr/bin/env node
/**
 * Lay the shape lessons out.
 *
 *   npm run content:shapes     rewrites app/lessons/eng-nur-shapes.json,
 *                              app/stages/shapepage.json
 *                              and app/lessons/eng-nur-shapes-check.json
 *
 * The lesson is one plain page and a low table, and ONE idea a child must
 * see: the clock IS a circle. "Hello kids!" first, with the ten shapes
 * popping up on the table, each with a face. Then for each of the ten shapes,
 * four things. The shape itself, big, drawing its own bold outline ("This is
 * a circle."). And after it three real things of that shape: the thing stands
 * big in the middle, the shape steps to the left and throws its outline over,
 * and the outline lies down on the thing's own edge ("This is a clock. The
 * clock is a circle."). The things already named wait small at the right,
 * still wearing the outline, so the family of three builds up.
 *
 * It was a playroom full of toys, where the thing being named was a tenth of
 * the picture on a far table among shelves, bunting and balloons, and nothing
 * showed what a clock has to do with a circle but the two words.
 *
 * What stands where on the table is in app/src/builders/shapematch-plan.js,
 * which the browser (app/src/builders/shapematch.js, which draws it all)
 * reads too. The page is this lesson's own (app/stages/shapepage.json,
 * written here). The check is still played in the playroom
 * (app/stages/playroom.json, tools/build/playroom.js), which this does not
 * touch.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision now: a step exists for each thing
 * that is named. Marathi and Odia come from raw/translations/, as they do for
 * every lesson. A clip is named after its step (eng-nur-shapes-s07.mp3), so
 * adding or moving a step means recording again from that step on.
 *
 * The check keeps its words, clips and lengths from the lesson file as it
 * stands: to change one of its sentences, edit that file.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { playroomPlan } from '../../app/src/builders/playroom-plan.js';
import { SHAPE_COLOURS } from '../../app/src/builders/shape-plan.js';
import { FAMILIES, PAGES, SPOT, TABLE } from '../../app/src/builders/shapematch-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, cap, shelfThing } from '../lib/shelf.js';

/**
 * The ten shapes, in the order the lesson says them. The colour of each is
 * in shape-plan.js, because the land's floor tiles use it too.
 *
 * The Hindi names are the ones the lesson says aloud. A semicircle is
 * "आधा गोला" (half a circle), not the textbook "अर्धवृत्त": a circle is "गोला"
 * in this lesson, so half of one is a word a child already has.
 *
 * `things` are three real things a child knows in that shape, clearest
 * first, and no thing twice in the lesson. `name` is what is written over the
 * thing; `say` is the line the voice speaks while it has the middle of the
 * table. How each is drawn, and which way up its shape lies on it, is the
 * browser's (shapematch.js, shapematch-plan.js), under the same `id`.
 */
const SHAPES = [
  {
    id: 'circle', word: 'CIRCLE', hindi: 'गोला',
    say: { en: 'This is a circle.', hi: 'यह गोला है।' },
    things: [
      { id: 'clock', name: { en: 'Clock', hi: 'घड़ी' }, say: { en: 'This is a clock. The clock is a circle.', hi: 'यह घड़ी है। इसका आकार गोला है।' } },
      { id: 'plate', name: { en: 'Plate', hi: 'थाली' }, say: { en: 'This is a plate. The plate is a circle.', hi: 'यह थाली है। इसका आकार गोला है।' } },
      { id: 'biscuit', name: { en: 'Biscuit', hi: 'बिस्कुट' }, say: { en: 'This is a biscuit. The biscuit is a circle.', hi: 'यह बिस्कुट है। इसका आकार गोला है।' } },
    ],
  },
  {
    id: 'square', word: 'SQUARE', hindi: 'वर्ग',
    say: { en: 'This is a square.', hi: 'यह वर्ग है।' },
    things: [
      { id: 'carrom', name: { en: 'Carrom board', hi: 'कैरम बोर्ड' }, say: { en: 'This is a carrom board. The carrom board is a square.', hi: 'यह कैरम बोर्ड है। इसका आकार वर्ग है।' } },
      { id: 'window', name: { en: 'Window', hi: 'खिड़की' }, say: { en: 'This is a window. The window is a square.', hi: 'यह खिड़की है। इसका आकार वर्ग है।' } },
      { id: 'dice', name: { en: 'Dice', hi: 'पासा' }, say: { en: 'This is a dice. The dice is a square.', hi: 'यह पासा है। इसका आकार वर्ग है।' } },
    ],
  },
  {
    id: 'triangle', word: 'TRIANGLE', hindi: 'त्रिभुज',
    say: { en: 'This is a triangle.', hi: 'यह त्रिभुज है।' },
    things: [
      { id: 'pizza', name: { en: 'Pizza slice', hi: 'पिज़्ज़ा का टुकड़ा' }, say: { en: 'This is a slice of pizza. The slice is a triangle.', hi: 'यह पिज़्ज़ा का टुकड़ा है। इसका आकार त्रिभुज है।' } },
      { id: 'samosa', name: { en: 'Samosa', hi: 'समोसा' }, say: { en: 'This is a samosa. The samosa is a triangle.', hi: 'यह समोसा है। इसका आकार त्रिभुज है।' } },
      { id: 'hat', name: { en: 'Party hat', hi: 'पार्टी की टोपी' }, say: { en: 'This is a party hat. The party hat is a triangle.', hi: 'यह पार्टी की टोपी है। इसका आकार त्रिभुज है।' } },
    ],
  },
  {
    id: 'rectangle', word: 'RECTANGLE', hindi: 'आयत',
    say: { en: 'This is a rectangle.', hi: 'यह आयत है।' },
    things: [
      { id: 'door', name: { en: 'Door', hi: 'दरवाज़ा' }, say: { en: 'This is a door. The door is a rectangle.', hi: 'यह दरवाज़ा है। इसका आकार आयत है।' } },
      { id: 'book', name: { en: 'Book', hi: 'किताब' }, say: { en: 'This is a book. The book is a rectangle.', hi: 'यह किताब है। इसका आकार आयत है।' } },
      { id: 'phone', name: { en: 'Phone', hi: 'फ़ोन' }, say: { en: 'This is a phone. The phone is a rectangle.', hi: 'यह फ़ोन है। इसका आकार आयत है।' } },
    ],
  },
  {
    id: 'oval', word: 'OVAL', hindi: 'अंडाकार',
    say: { en: 'This is an oval.', hi: 'यह अंडाकार है।' },
    things: [
      { id: 'egg', name: { en: 'Egg', hi: 'अंडा' }, say: { en: 'This is an egg. The egg is an oval.', hi: 'यह अंडा है। इसका आकार अंडाकार है।' } },
      { id: 'mirror', name: { en: 'Mirror', hi: 'आईना' }, say: { en: 'This is a mirror. The mirror is an oval.', hi: 'यह आईना है। इसका आकार अंडाकार है।' } },
      { id: 'lemon', name: { en: 'Lemon', hi: 'नींबू' }, say: { en: 'This is a lemon. The lemon is an oval.', hi: 'यह नींबू है। इसका आकार अंडाकार है।' } },
    ],
  },
  {
    id: 'star', word: 'STAR', hindi: 'तारा',
    say: { en: 'This is a star.', hi: 'यह तारा है।' },
    things: [
      { id: 'starfish', name: { en: 'Starfish', hi: 'तारामछली' }, say: { en: 'This is a starfish. The starfish is a star.', hi: 'यह तारामछली है। इसका आकार तारा है।' } },
      { id: 'gold', name: { en: 'Golden star', hi: 'सुनहरा तारा' }, say: { en: 'This is a golden star.', hi: 'यह सुनहरा तारा है।' } },
      { id: 'red', name: { en: 'Red star', hi: 'लाल तारा' }, say: { en: 'This is a red star.', hi: 'यह लाल तारा है।' } },
    ],
  },
  {
    id: 'diamond', word: 'DIAMOND', hindi: 'हीरा',
    say: { en: 'This is a diamond.', hi: 'यह हीरा है।' },
    things: [
      { id: 'kite', name: { en: 'Kite', hi: 'पतंग' }, say: { en: 'This is a kite. The kite is a diamond.', hi: 'यह पतंग है। इसका आकार हीरा है।' } },
      { id: 'card', name: { en: 'Red diamond', hi: 'लाल हीरा' }, say: { en: 'This is a red diamond.', hi: 'यह लाल हीरा है।' } },
      { id: 'patang', name: { en: 'Purple kite', hi: 'बैंगनी पतंग' }, say: { en: 'This is a purple kite. It is a diamond too.', hi: 'यह बैंगनी पतंग है। इसका आकार भी हीरा है।' } },
    ],
  },
  {
    id: 'heart', word: 'HEART', hindi: 'दिल',
    say: { en: 'This is a heart.', hi: 'यह दिल है।' },
    things: [
      { id: 'balloon', name: { en: 'Balloon', hi: 'गुब्बारा' }, say: { en: 'This is a balloon. The balloon is a heart.', hi: 'यह गुब्बारा है। इसका आकार दिल है।' } },
      { id: 'chocolates', name: { en: 'Chocolate box', hi: 'चॉकलेट का डिब्बा' }, say: { en: 'This is a box of chocolates. The box is a heart.', hi: 'यह चॉकलेट का डिब्बा है। इसका आकार दिल है।' } },
      { id: 'lollipops', name: { en: 'Lollipops', hi: 'लॉलीपॉप' }, say: { en: 'These are lollipops. The lollipops are hearts.', hi: 'ये लॉलीपॉप हैं। इनका आकार दिल है।' } },
    ],
  },
  {
    id: 'crescent', word: 'CRESCENT', hindi: 'अर्धचंद्र',
    say: { en: 'This is a crescent.', hi: 'यह अर्धचंद्र है।' },
    things: [
      { id: 'moon', name: { en: 'Moon', hi: 'चाँद' }, say: { en: 'This is the moon. The moon is a crescent.', hi: 'यह चाँद है। इसका आकार अर्धचंद्र है।' } },
      { id: 'banana', name: { en: 'Banana', hi: 'केला' }, say: { en: 'This is a banana. The banana is a crescent.', hi: 'यह केला है। इसका आकार अर्धचंद्र है।' } },
      { id: 'cashew', name: { en: 'Cashew nut', hi: 'काजू' }, say: { en: 'This is a cashew nut. The cashew is a crescent.', hi: 'यह काजू है। इसका आकार अर्धचंद्र है।' } },
    ],
  },
  {
    id: 'semicircle', word: 'SEMICIRCLE', hindi: 'आधा गोला',
    say: { en: 'This is a semicircle.', hi: 'यह आधा गोला है।' },
    things: [
      { id: 'slice', name: { en: 'Watermelon slice', hi: 'तरबूज़ का टुकड़ा' }, say: { en: 'This is a slice of watermelon. The slice is a semicircle.', hi: 'यह तरबूज़ का टुकड़ा है। इसका आकार आधा गोला है।' } },
      { id: 'fan', name: { en: 'Hand fan', hi: 'हाथ का पंखा' }, say: { en: 'This is a fan. The fan is a semicircle.', hi: 'यह पंखा है। इसका आकार आधा गोला है।' } },
      { id: 'bowl', name: { en: 'Bowl', hi: 'कटोरा' }, say: { en: 'This is a bowl. The bowl is a semicircle.', hi: 'यह कटोरा है। इसका आकार आधा गोला है।' } },
    ],
  },
];
const byId = Object.fromEntries(SHAPES.map((s) => [s.id, s]));

/** The lesson's first words, with its name over the table, every letter in the colour of a shape. */
const HELLO = {
  word: 'SHAPES', hindi: 'आकार',
  letters: ['circle', 'square', 'triangle', 'rectangle', 'star', 'heart'],
  say: { en: 'Hello kids! Today we will learn shapes.', hi: 'नमस्ते बच्चो! आज हम आकार सीखेंगे।' },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, shape: 5500, thing: 7500 };

/**
 * The check: which shapes each round offers, and the one it asks for. The
 * questions are the lesson's own ("Which one is the triangle?"). The last
 * round is real things instead of pieces: the shape has to be found in a
 * thing, and no colour gives it away.
 */
const ROUNDS = [
  { shapes: ['circle', 'square', 'triangle', 'star'], answer: 'triangle' },
  // The thin diamond stands between the two wide ones: side by side, the oval and the rectangle ran 5 cm into each other.
  { shapes: ['oval', 'diamond', 'rectangle', 'circle'], answer: 'circle' },
  {
    shapes: ['star', 'square', 'oval', 'triangle'],
    answer: 'star',
    things: { star: { model: 'realstar' }, square: { model: 'realcarrom' }, oval: { model: 'realegg' }, triangle: { model: 'realpizzaslice' } },
  },
];

/**
 * The playroom is many kinds of model, and says why.
 */
const ROOM = {
  distinctProps: 40,
  room: 'The playroom is about forty kinds of model because a room full of toys is many kinds of thing: the room, a carpet, a table, a shelf unit, and thirty-odd toys on the shelves and the floor. Each kind is fetched once; the shelf unit and every small toy on a shelf are drawn in all their places with one stroke a kind.',
};

/** The checker adds up every model the check places, and twice over because the room has sun shadows. */
const CHECK_BUDGET = {
  triangles: 420000,
  drawCalls: 200,
  distinctProps: ROOM.distinctProps,
  why: 'The eight pieces and four real things of the three rounds are all placed, but a round shows four of them; the checker counts them all at once, and twice over because the room has sun shadows. ' + ROOM.room,
};

const plan = playroomPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/** One shape as a solid piece, stood on the table. */
const piece = (id, shape, size, x, z, more = {}) => ({
  id, build: 'shapepiece', contact: false,
  params: { kind: shape.id, size, color: SHAPE_COLOURS[shape.id], stand: true, ...more },
  position: at(x, plan.table.top, z),
  arrive: 'pop',
});

/** One thing stood on the table, grown or shrunk to the room the plan gives a thing. */
function onTable(id, thing, x = plan.table.x, fit = plan.fit) {
  const room = { ...fit, ...(thing.fit ?? {}) };
  const { ring, ...stood } = shelfThing(library, id, thing, x, plan.table.top, plan.table.z, room);
  return stood;
}

/* ------------------------------------------------------------ the lesson -- */

/** The ink of a thing's name and of all the Hindi: nearly black, a little warm. */
const INK = '#2b2433';
const round = (v) => Number(v.toFixed(3));

/**
 * Where words go, in the land's own space. A word is solid letters with its
 * Hindi under it, always: `y` is the foot of the letters, `most` their cap
 * height at the most, `widest` the room the word has; `hindi` is the foot of
 * the Hindi's own box and `card` that box's height (the writing is the
 * middle half of it).
 *
 *   NAME   over the middle of the table: the name of whatever stands there
 *          (the shape on its own step, then each thing)
 *   TAG    the shape's own name, small, over the shape once it has stepped to
 *          the left: "clock" and "circle" are in front of the child together.
 *          It is higher than the top of the widest things (a book, a slice of
 *          watermelon), whose corner comes nearest to it
 *
 * Both hang a little behind the table's middle, on plain page, and nothing on
 * the table reaches them: the tallest thing ends 1.62 m up (plan: hero.high).
 * `most` is set so that every name comes out one size: the longest of them
 * ("WATERMELON SLICE", "SEMICIRCLE") still has room at that height.
 */
const NAME = { x: SPOT.hero.x, y: 2.14, z: TABLE.z - 0.2, most: 0.22, widest: 3.3, hindi: 1.775, card: 0.32 };
const TAG = { x: SPOT.pal.x, y: 1.58, z: TABLE.z - 0.1, most: 0.11, widest: 1.03, hindi: 1.35, card: 0.21 };

/** Metres wide for each metre of height. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
/** The room between two words of one name, in cap heights. */
const GAP = 0.42;

const solid = (id, text, height, color, x, where, more = {}) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: text, height, depth: round(height * 0.14), drop: 0, color, float: false, shadow: false, halo: 0, spacing: SPACING, ...more },
  position: at(round(x), where.y, where.z),
});

/**
 * A name, written: its English in solid capitals and its Hindi under it. The
 * letters have no space among them, so a name of several words is as many
 * sets of letters side by side on one line.
 */
function words(id, english, hindi, where, color) {
  const parts = english.toUpperCase().split(' ');
  const perMetre = parts.reduce((sum, text) => sum + wide(text), 0) + GAP * (parts.length - 1);
  const height = Math.min(where.most, Math.floor((where.widest / perMetre) * 100) / 100);
  let left = where.x - (perMetre * height) / 2;
  const letters = parts.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return solid(parts.length > 1 ? `${id}En${i + 1}` : `${id}En`, text, height, color, middle, where);
  });
  return [
    ...letters,
    {
      id: `${id}Hi`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: where.card, ink: INK, bare: true },
      position: at(where.x, where.hindi, where.z),
    },
  ];
}

/** The title: one letter to an object, so that each can have the colour of a shape. They land one after another. */
function title() {
  const height = letterHeight(font, HELLO.word, 0.3, NAME.widest);
  const em = height / 0.714;
  const advance = (c) => (font.glyphs[c].advance / font.unitsPerEm) * em;
  const chars = [...HELLO.word];
  const total = chars.reduce((sum, c) => sum + advance(c), 0) + SPACING * em * (chars.length - 1);
  let pen = -total / 2;
  const objects = chars.map((c, i) => {
    const x = pen + advance(c) / 2;
    pen += advance(c) + SPACING * em;
    return solid(`title${i + 1}`, c, height, SHAPE_COLOURS[HELLO.letters[i]], NAME.x + x, NAME, { drop: 0.5, wait: round(i * 0.12) });
  });
  objects.push({
    id: 'titleHi', build: 'glyph', contact: false, castShadow: false,
    params: { char: HELLO.hindi, height: NAME.card, ink: INK, bare: true },
    position: at(NAME.x, NAME.hindi, NAME.z),
  });
  return objects;
}

/**
 * What is on the table in one step: `shapeshow` (shapematch.js) draws and
 * moves all of it from the step's own clock. One object to a step, because
 * every step shows something different there.
 *
 * `lift` and `land` are when the outline leaves the shape and when it lies
 * down on the thing, in seconds: as the voice says "The clock is a circle."
 */
const show = (n, params) => ({
  id: `show${String(n).padStart(2, '0')}`, build: 'shapeshow', contact: false,
  params: { ...params, step: n },
  position: at(0, TABLE.top, TABLE.z),
});
const MATCH = { lift: 1.9, land: 2.85 };

/** The page: one colour all round that changes with the shape, and the table. */
async function page(firstStep) {
  const file = stageFile('shapepage');
  const pages = [`1:${PAGES.hello}`, ...SHAPES.map((shape) => `${firstStep[shape.id]}:${PAGES[shape.id]}`)].join(' ');
  const stage = {
    id: 'shapepage',
    _comment:
      'The page the shapes lesson is told on (tools/build/shapes.js): one soft colour all round, overhead and underfoot, a new ' +
      'one for each shape, and a low pale table two metres in front of the child. The lesson stands one shape and one thing on ' +
      'it at a time, big. It was the playroom, where the thing on the table was a tenth of the picture among shelves, bunting ' +
      'and balloons. WRITTEN BY tools/build/shapes.js: change the place there, not here.',
    sky: { hdri: 'cloudy.jpg', intensity: 0.5 },
    sun: {
      position: '-4 9 7', color: '#fff4e2', intensity: 1.25,
      _comment: 'To the left of the child and behind them: the face of whatever stands on the table is in the light, and its shadow falls back and to the right on the table top.',
    },
    light: { sky: '#fffaf2', ground: '#f6e7d2', intensity: 0.3 },
    shadows: true,
    shadow: {
      extent: 7, mapSize: 3072, centre: at(0, 0, TABLE.z), contact: 0.3,
      _comment: 'Tight round the table: the shadow of the thing on it is sharp.',
    },
    start: { position: '0 1.25 0', facing: 0 },
    props: [
      {
        build: 'tintpage', position: '0 0 0', contact: false, castShadow: false,
        params: { pages, shade: '#6b5137', strength: 0.16 },
        _comment: 'From which step each colour is the page ("6:#ffe9dc": from step six). Each shape has its own, pale and far from the colours of its things, and one melts into the next.',
      },
      {
        id: 'shapeTable', build: 'shapetable', position: at(0, 0, TABLE.z), contact: false,
        params: { wide: TABLE.wide, deep: TABLE.deep, top: TABLE.top },
        _comment: `Its top is ${TABLE.top} m up, so everything on it stands whole above the teacher's bar, and a thing a metre tall is still under the words.`,
      },
    ],
  };
  await fs.writeFile(file, `${JSON.stringify(stage, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${stage.props.length} props`);
}

async function teach() {
  const file = lessonFile('eng-nur-shapes');
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  const ids = (list) => list.map((one) => one.id);
  const objects = [];
  const { steps, add: step } = stepsFor('eng-nur-shapes', tables, old);
  const put = (...made) => { objects.push(...made); return ids(made); };
  const firstStep = {};

  // The plan and this list must name the same things in the same order: the browser draws by the plan.
  SHAPES.forEach((shape, i) => {
    const family = FAMILIES[i];
    if (family?.id !== shape.id || family.things.map((t) => t.id).join() !== shape.things.map((t) => t.id).join()) {
      throw new Error(`shapematch-plan.js and tools/build/shapes.js disagree about ${shape.id}`);
    }
  });

  // "Hello kids!": the title over the table, and the ten shapes popping up on it one after another.
  step(HELLO.say, LENGTH.hello, { show: [...put(...title()), ...put(show(1, { scene: 'hello' }))] });

  for (const shape of SHAPES) {
    const { id } = shape;
    const name = cap(id);
    const colour = SHAPE_COLOURS[id];
    firstStep[id] = steps.length + 1;

    // "This is a circle": the shape itself, big, drawing its own bold outline, under its name.
    step(shape.say, LENGTH.shape, {
      show: [...put(...words(`name${name}`, shape.word, shape.hindi, NAME, colour)), ...put(show(steps.length + 1, { scene: 'name', shape: id }))],
    });

    // "This is a clock. The clock is a circle.": the thing in the middle under its own name, the shape at the left
    // under its name, small; and the outline goes from one to the other.
    const tag = put(...words(`tag${name}`, shape.word, shape.hindi, TAG, colour));
    for (const t of shape.things) {
      step(t.say, LENGTH.thing, {
        show: [
          ...tag,
          ...put(...words(`${id}_${t.id}`, t.name.en, t.name.hi, NAME, INK)),
          ...put(show(steps.length + 1, { scene: 'thing', shape: id, thing: t.id, ...MATCH })),
        ],
      });
    }
  }

  await page(firstStep);

  const lesson = {
    id: old.id,
    template: 'identify',
    stage: 'shapepage',
    notes:
      'Ten shapes on one plain page, and one idea to SEE: the clock IS a circle. "Hello kids!" first, under the word SHAPES with ' +
      'every letter in the colour of a shape, while the ten shapes pop up on the table, each with a face. Then for each shape: the ' +
      'shape itself, big, drawing its own bold outline with a bright bead ("This is a circle."), and after it three real things of ' +
      'that shape. Each thing stands big in the middle under its name; the shape has stepped to the left, under its own name, and ' +
      'throws its outline over: the outline lifts off the shape, flies across, turns if it must and lies down on the thing\'s own ' +
      'edge as the voice says "The clock is a circle." The things already named wait small at the right, still wearing the ' +
      'outline, so the family of three builds up; a new shape clears them and changes the colour of the page. Every shape keeps ' +
      'one colour all through, and its outline is the only pointer. Every thing is drawn from the outline it teaches ' +
      '(app/src/builders/shapematch.js), so the outline fits it exactly. ' +
      'Words and layout both come from `npm run content:shapes` (tools/build/shapes.js): change them there.',
    // The lesson runs on into its two games: touch the shape on the table, then find the shapes in the classroom.
    next: 'eng-nur-shapes-check',
    objects,
    steps,
  };
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}

/* ------------------------------------------------------------- the check -- */

async function check() {
  const file = lessonFile('eng-nur-shapes-check');
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  if (old.steps.length !== ROUNDS.length) throw new Error(`eng-nur-shapes-check has ${old.steps.length} steps; this lays out ${ROUNDS.length}`);

  // Four places in a row along the table.
  const { apart, piece: size, fit } = plan.row;
  const across = (i) => plan.table.x + (i - 1.5) * apart;

  const objects = [];
  const steps = ROUNDS.map((round, r) => {
    const show = [];
    let answer = null;

    round.shapes.forEach((id, i) => {
      const object = round.things
        // Real things, stood in a row along the table.
        ? { ...onTable(`r${r + 1}_${id}`, round.things[id], across(i), fit), ring: 0.3 }
        // Pieces, stood in a row, each in the colour it had in the lesson.
        : piece(`r${r + 1}${cap(id)}`, byId[id], size, across(i), plan.table.z);
      objects.push(object);
      show.push(object.id);
      if (id === round.answer) answer = object.id;
    });

    return { ...old.steps[r], show, answer };
  });

  const lesson = {
    id: old.id,
    template: 'sort',
    stage: 'playroom',
    notes:
      'The touch game for the shapes lesson, at the play table in the same playroom. Rounds one and two stand four solid pieces ' +
      'in a row on the table, each in the colour it had in the lesson. Round three stands real things there instead, so the shape ' +
      'has to be found in a thing and no colour gives it away. Laid out by `npm run content:shapes` (tools/build/shapes.js).',
    budget: CHECK_BUDGET,
    next: 'eng-nur-find-shapes',
    objects,
    steps,
  };
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}

await teach();
await check();
