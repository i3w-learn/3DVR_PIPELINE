#!/usr/bin/env node
/**
 * Lay the shape lessons out in the playroom.
 *
 *   npm run content:shapes     rewrites app/lessons/eng-nur-shapes.json
 *                              and app/lessons/eng-nur-shapes-check.json
 *
 * The lesson is a teacher in a room full of toys, putting ONE thing on the
 * play table at a time, and the voice says what it is. "Hello kids!" first,
 * with ten small wooden shapes dropping onto the table one after another.
 * Then for each of the ten shapes, four things: the shape itself as a big
 * solid piece stood on the table, with a bead running round its edge, and
 * after it three real things of that shape, each dropping onto the table and
 * then looking slowly from side to side, with its name on the carpet in
 * front. The shape's name stays in the air over the table the whole time, so
 * "clock" and "circle" are in front of the child together.
 *
 * Where the table, the words and the cards are is in
 * app/src/builders/playroom-plan.js, which the tool that lays the room out
 * (tools/build/playroom.js) reads too.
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
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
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
 * first, and no thing twice in the lesson. `name` is the card over the thing;
 * `say` is the line the voice speaks while it is the one thing on the table.
 * `tilt` tips a flat thing up to face the child; `yaw` turns a long thing
 * side on.
 */
const SHAPES = [
  {
    id: 'circle', word: 'CIRCLE', hindi: 'गोला',
    say: { en: 'This is a circle.', hi: 'यह गोला है।' },
    things: [
      { id: 'clock', model: 'realclock', name: { en: 'Clock', hi: 'घड़ी' }, say: { en: 'This is a clock. The clock is a circle.', hi: 'यह घड़ी है। इसका आकार गोला है।' } },
      { id: 'plate', model: 'realplate', name: { en: 'Plate', hi: 'थाली' }, say: { en: 'This is a plate. The plate is a circle.', hi: 'यह थाली है। इसका आकार गोला है।' } },
      { id: 'biscuit', model: 'realcookie', name: { en: 'Biscuit', hi: 'बिस्कुट' }, say: { en: 'This is a biscuit. The biscuit is a circle.', hi: 'यह बिस्कुट है। इसका आकार गोला है।' } },
    ],
  },
  {
    id: 'square', word: 'SQUARE', hindi: 'वर्ग',
    say: { en: 'This is a square.', hi: 'यह वर्ग है।' },
    things: [
      { id: 'carrom', model: 'realcarrom', name: { en: 'Carrom board', hi: 'कैरम बोर्ड' }, say: { en: 'This is a carrom board. The carrom board is a square.', hi: 'यह कैरम बोर्ड है। इसका आकार वर्ग है।' } },
      { id: 'window', model: 'realwindow', name: { en: 'Window', hi: 'खिड़की' }, say: { en: 'This is a window. The window is a square.', hi: 'यह खिड़की है। इसका आकार वर्ग है।' } },
      { id: 'dice', model: 'realdice', name: { en: 'Dice', hi: 'पासा' }, say: { en: 'This is a dice. The dice is a square.', hi: 'यह पासा है। इसका आकार वर्ग है।' } },
    ],
  },
  {
    id: 'triangle', word: 'TRIANGLE', hindi: 'त्रिभुज',
    say: { en: 'This is a triangle.', hi: 'यह त्रिभुज है।' },
    things: [
      { id: 'pizza', model: 'realpizzaslice', name: { en: 'Pizza slice', hi: 'पिज़्ज़ा का टुकड़ा' }, say: { en: 'This is a slice of pizza. The slice is a triangle.', hi: 'यह पिज़्ज़ा का टुकड़ा है। इसका आकार त्रिभुज है।' } },
      { id: 'samosa', model: 'realsamosa', name: { en: 'Samosa', hi: 'समोसा' }, say: { en: 'This is a samosa. The samosa is a triangle.', hi: 'यह समोसा है। इसका आकार त्रिभुज है।' } },
      { id: 'hat', model: 'realpartyhat', name: { en: 'Party hat', hi: 'पार्टी की टोपी' }, say: { en: 'This is a party hat. The party hat is a triangle.', hi: 'यह पार्टी की टोपी है। इसका आकार त्रिभुज है।' } },
    ],
  },
  {
    id: 'rectangle', word: 'RECTANGLE', hindi: 'आयत',
    say: { en: 'This is a rectangle.', hi: 'यह आयत है।' },
    things: [
      { id: 'door', model: 'realdoor', name: { en: 'Door', hi: 'दरवाज़ा' }, say: { en: 'This is a door. The door is a rectangle.', hi: 'यह दरवाज़ा है। इसका आकार आयत है।' } },
      { id: 'book', model: 'realbook', tilt: 70, name: { en: 'Book', hi: 'किताब' }, say: { en: 'This is a book. The book is a rectangle.', hi: 'यह किताब है। इसका आकार आयत है।' } },
      { id: 'phone', model: 'realphone', name: { en: 'Phone', hi: 'फ़ोन' }, say: { en: 'This is a phone. The phone is a rectangle.', hi: 'यह फ़ोन है। इसका आकार आयत है।' } },
    ],
  },
  {
    id: 'oval', word: 'OVAL', hindi: 'अंडाकार',
    say: { en: 'This is an oval.', hi: 'यह अंडाकार है।' },
    things: [
      { id: 'egg', model: 'realegg', name: { en: 'Egg', hi: 'अंडा' }, say: { en: 'This is an egg. The egg is an oval.', hi: 'यह अंडा है। इसका आकार अंडाकार है।' } },
      { id: 'mirror', model: 'realmirror', name: { en: 'Mirror', hi: 'आईना' }, say: { en: 'This is a mirror. The mirror is an oval.', hi: 'यह आईना है। इसका आकार अंडाकार है।' } },
      { id: 'lemon', model: 'reallemon', name: { en: 'Lemon', hi: 'नींबू' }, say: { en: 'This is a lemon. The lemon is an oval.', hi: 'यह नींबू है। इसका आकार अंडाकार है।' } },
    ],
  },
  {
    id: 'star', word: 'STAR', hindi: 'तारा',
    say: { en: 'This is a star.', hi: 'यह तारा है।' },
    things: [
      { id: 'starfish', model: 'realstarfish', name: { en: 'Starfish', hi: 'तारामछली' }, say: { en: 'This is a starfish. The starfish is a star.', hi: 'यह तारामछली है। इसका आकार तारा है।' } },
      { id: 'gold', model: 'realstar', name: { en: 'Golden star', hi: 'सुनहरा तारा' }, say: { en: 'This is a golden star.', hi: 'यह सुनहरा तारा है।' } },
      { id: 'red', model: 'realredstar', name: { en: 'Red star', hi: 'लाल तारा' }, say: { en: 'This is a red star.', hi: 'यह लाल तारा है।' } },
    ],
  },
  {
    id: 'diamond', word: 'DIAMOND', hindi: 'हीरा',
    say: { en: 'This is a diamond.', hi: 'यह हीरा है।' },
    things: [
      { id: 'kite', model: 'realdiamondkite', name: { en: 'Kite', hi: 'पतंग' }, say: { en: 'This is a kite. The kite is a diamond.', hi: 'यह पतंग है। इसका आकार हीरा है।' } },
      { id: 'card', model: 'realcarddiamond', name: { en: 'Red diamond', hi: 'लाल हीरा' }, say: { en: 'This is a red diamond.', hi: 'यह लाल हीरा है।' } },
      { id: 'patang', model: 'realpatang', name: { en: 'Purple kite', hi: 'बैंगनी पतंग' }, say: { en: 'This is a purple kite. It is a diamond too.', hi: 'यह बैंगनी पतंग है। इसका आकार भी हीरा है।' } },
    ],
  },
  {
    id: 'heart', word: 'HEART', hindi: 'दिल',
    say: { en: 'This is a heart.', hi: 'यह दिल है।' },
    things: [
      { id: 'balloon', model: 'realheartballoon', name: { en: 'Balloon', hi: 'गुब्बारा' }, say: { en: 'This is a balloon. The balloon is a heart.', hi: 'यह गुब्बारा है। इसका आकार दिल है।' } },
      { id: 'chocolates', model: 'realheartbox', name: { en: 'Chocolate box', hi: 'चॉकलेट का डिब्बा' }, say: { en: 'This is a box of chocolates. The box is a heart.', hi: 'यह चॉकलेट का डिब्बा है। इसका आकार दिल है।' } },
      { id: 'lollipops', model: 'realheartcandy', name: { en: 'Lollipops', hi: 'लॉलीपॉप' }, say: { en: 'These are lollipops. The lollipops are hearts.', hi: 'ये लॉलीपॉप हैं। इनका आकार दिल है।' } },
    ],
  },
  {
    id: 'crescent', word: 'CRESCENT', hindi: 'अर्धचंद्र',
    say: { en: 'This is a crescent.', hi: 'यह अर्धचंद्र है।' },
    things: [
      { id: 'moon', model: 'realmoon', name: { en: 'Moon', hi: 'चाँद' }, say: { en: 'This is the moon. The moon is a crescent.', hi: 'यह चाँद है। इसका आकार अर्धचंद्र है।' } },
      { id: 'banana', model: 'realbanana', tilt: 65, name: { en: 'Banana', hi: 'केला' }, say: { en: 'This is a banana. The banana is a crescent.', hi: 'यह केला है। इसका आकार अर्धचंद्र है।' } },
      { id: 'cashew', model: 'realcashew', name: { en: 'Cashew nut', hi: 'काजू' }, say: { en: 'This is a cashew nut. The cashew is a crescent.', hi: 'यह काजू है। इसका आकार अर्धचंद्र है।' } },
    ],
  },
  {
    id: 'semicircle', word: 'SEMICIRCLE', hindi: 'आधा गोला',
    say: { en: 'This is a semicircle.', hi: 'यह आधा गोला है।' },
    things: [
      { id: 'slice', model: 'realmelonslice', name: { en: 'Watermelon slice', hi: 'तरबूज़ का टुकड़ा' }, say: { en: 'This is a slice of watermelon. The slice is a semicircle.', hi: 'यह तरबूज़ का टुकड़ा है। इसका आकार आधा गोला है।' } },
      { id: 'fan', model: 'realhandfan', name: { en: 'Hand fan', hi: 'हाथ का पंखा' }, say: { en: 'This is a fan. The fan is a semicircle.', hi: 'यह पंखा है। इसका आकार आधा गोला है।' } },
      { id: 'bowl', model: 'realbowl', name: { en: 'Bowl', hi: 'कटोरा' }, say: { en: 'This is a bowl. The bowl is a semicircle.', hi: 'यह कटोरा है। इसका आकार आधा गोला है।' } },
    ],
  },
];
const byId = Object.fromEntries(SHAPES.map((s) => [s.id, s]));

/** The lesson's first words, with its name in the air over the table, every letter in the colour of a shape. */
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

/** The card a name is written on: the cream of drawing paper. */
const CARD = '#fff7df';

/** A thing on the table does not spin: most of these are flat, and a plate seen edge on is a line. It looks slowly from side to side. */
const LOOK = { period: 8, swing: 24 };
/** And the solid piece a little less, so the bead on its edge is easy to follow. */
const SWAY = { period: 9, swing: 14 };

/**
 * The playroom is many kinds of model, and says why once, for both lessons.
 */
const ROOM = {
  distinctProps: 40,
  room: 'The playroom is about forty kinds of model because a room full of toys is many kinds of thing: the room, a carpet, a table, a shelf unit, and thirty-odd toys on the shelves and the floor. Each kind is fetched once; the shelf unit and every small toy on a shelf are drawn in all their places with one stroke a kind.',
};

/**
 * The checker adds up every model the lesson places, and twice over because
 * the room has sun shadows. This lesson places thirty and shows one.
 */
const TEACH_BUDGET = {
  triangles: 620000,
  drawCalls: 260,
  distinctProps: ROOM.distinctProps,
  why: 'All thirty real things for the ten shapes are placed, but a step shows one of them (the first step, ten small solid pieces); the checker counts them all at once, and twice over because the room has sun shadows. ' + ROOM.room,
};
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

/** How wide `glyph` makes a card for these words (its own sum, app/src/builders/glyph.js). */
function cardWidth(text, height) {
  const glyphs = [...text].filter((c) => !/[ऺ-ॏॕ-ॗॢॣ़]/.test(c)).length || 1;
  return glyphs === 1 ? height : height * (0.54 * glyphs + 0.4);
}

/** A word in solid letters in the air over the table: they drop in from under the ceiling and then bob a little. */
const letters = (id, word, height, color, x, y, z, more = {}) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: word, height, depth: 0.2, drop: 1.1, color, float: true, shadow: false, spacing: SPACING, ...more },
  position: at(x, y, z),
});

/** A word on a card. */
const card = (id, text, height, x, y, z) => ({
  id, build: 'glyph', contact: false, castShadow: false,
  params: { char: text, height, card: CARD },
  position: at(x, y, z),
  arrive: 'pop',
});

/** A shape's name over the table: the word in solid letters of the shape's colour, and its Hindi on a card under it. */
function sign(shape) {
  const name = cap(shape.id);
  const height = letterHeight(font, shape.word, plan.word.most, plan.word.widest);
  return [
    letters(`word${name}`, shape.word, height, SHAPE_COLOURS[shape.id], plan.table.x, plan.word.y, plan.word.z),
    card(`hindi${name}`, shape.hindi, plan.hindi.height, plan.table.x, plan.hindi.y, plan.hindi.z),
  ];
}

/** The title: one letter to an object, so that each can have the colour of a shape. They land one after another. */
function title() {
  const height = letterHeight(font, HELLO.word, plan.word.most, plan.word.widest);
  const em = height / 0.714;
  const advance = (c) => (font.glyphs[c].advance / font.unitsPerEm) * em;
  const chars = [...HELLO.word];
  const total = chars.reduce((sum, c) => sum + advance(c), 0) + SPACING * em * (chars.length - 1);
  let pen = -total / 2;
  const objects = chars.map((c, i) => {
    const x = pen + advance(c) / 2;
    pen += advance(c) + SPACING * em;
    return letters(`title${i + 1}`, c, height, SHAPE_COLOURS[HELLO.letters[i]], plan.table.x + x, plan.word.y, plan.word.z, { wait: i * 0.12 });
  });
  objects.push(card('helloHindi', HELLO.hindi, plan.hindi.height, plan.table.x, plan.hindi.y, plan.hindi.z));
  return objects;
}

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

/** The name of the thing on the table, on the carpet in front of it: English over Hindi. */
function label(id, name) {
  const { y, z, height, gap } = plan.label;
  return [
    card(`${id}En`, name.en, height, plan.table.x, y + height + gap, z),
    card(`${id}Hi`, name.hi, height, plan.table.x, y, z),
  ];
}

/* ------------------------------------------------------------ the lesson -- */

async function teach() {
  const file = lessonFile('eng-nur-shapes');
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  const objects = [...title()];
  const { steps, add: step } = stepsFor('eng-nur-shapes', tables, old);

  // "Hello kids!": the title in the air, and ten small solid shapes that drop onto the table one after another.
  const { front, behind, apart, back } = plan.hello;
  SHAPES.forEach((shape, i) => {
    const row = Math.floor(i / 5);
    objects.push({
      ...piece(`hello${cap(shape.id)}`, shape, row ? behind : front, plan.table.x + ((i % 5) - 2) * apart, plan.table.z + 0.24 - row * back),
      // Each from a little higher than the one before, so they land in turn, left to right, the front row and then the back.
      arrive: { how: 'fall', from: 0.8 + i * 0.22, duration: 0.55 + i * 0.16 },
    });
  });
  step(HELLO.say, LENGTH.hello, { show: objects.map((o) => o.id) });

  for (const shape of SHAPES) {
    const { id } = shape;
    const name = cap(id);
    const heading = [`word${name}`, `hindi${name}`];
    objects.push(...sign(shape));

    // "This is a circle": the shape itself, stood on the table with a bead running round its edge, and its name.
    objects.push({ ...piece(`big${name}`, shape, plan.piece, plan.table.x, plan.table.z, { trace: true }), turn: SWAY });
    step(shape.say, LENGTH.shape, { show: [...heading, `big${name}`] });

    // "This is a clock. The clock is a circle.": one real thing, named, under the shape's name.
    for (const t of shape.things) {
      const thingId = `${id}_${t.id}`;
      // It drops onto the table from a little way up, and then looks slowly from side to side.
      objects.push({ ...onTable(thingId, t), arrive: { how: 'fall', from: 1.1, duration: 0.8 }, turn: LOOK });
      const cards = label(thingId, t.name);
      objects.push(...cards);
      step(t.say, LENGTH.thing, { show: [...heading, thingId, ...cards.map((c) => c.id)] });
    }
  }

  const lesson = {
    id: old.id,
    template: 'identify',
    stage: 'playroom',
    notes:
      'Ten shapes in a playroom full of toys, one thing at a time. "Hello kids!" first, under the word SHAPES in the air ' +
      'with every letter in the colour of a shape, while ten small solid shapes drop onto the play table one after another. Then for ' +
      'each shape: the shape as a big solid piece stood on the table with a bead running round its edge ("This is a circle."), and ' +
      'after it three real things of that shape, one after another, each dropping onto the table and looking from side to side, with ' +
      'its name on the carpet in front ("This is a clock. The clock is a circle."). The shape\'s name stays in the air over the table in ' +
      'solid letters and in Hindi all the while. Every shape keeps one colour all through. ' +
      'Words and layout both come from `npm run content:shapes` (tools/build/shapes.js): change them there.',
    budget: TEACH_BUDGET,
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
