#!/usr/bin/env node
/**
 * Lay the shape lessons out on the board in shape land.
 *
 *   npm run content:shapes     rewrites app/lessons/eng-nur-shapes.json
 *                              and app/lessons/eng-nur-shapes-check.json
 *
 * The lesson is a teacher with a stack of picture cards: "Hello kids!", then
 * ONE thing on the board at a time, and the voice says what it is. For each
 * of the ten shapes that is four cards: the shape itself as a big solid piece
 * with a bead running round its edge, then three real things of that shape,
 * one after another, each with its name over it. The shape's name stays up on
 * the left the whole time, so "clock" and "circle" are on the board together.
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

import { SHAPE_COLOURS, shapePlan } from '../../app/src/builders/shape-plan.js';
import { FONTS_DIR, LIBRARY_FILE, RAW_DIR, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, shelfThing } from '../lib/shelf.js';

/** Where the land stands the board: the face of its panel, as z. Must match app/stages/shapeland.json. */
const BOARD_Z = -6;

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
 * `say` is the line the voice speaks while it is the one thing on the board.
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

/** The lesson's first words, with the land's name up on the board. */
const HELLO = {
  word: 'SHAPES', hindi: 'आकार',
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
  { shapes: ['oval', 'rectangle', 'diamond', 'circle'], answer: 'circle' },
  {
    shapes: ['star', 'square', 'oval', 'triangle'],
    answer: 'star',
    things: { star: { model: 'realstar' }, square: { model: 'realcarrom' }, oval: { model: 'realegg' }, triangle: { model: 'realpizzaslice' } },
  },
];

/** How big the pieces are: metres to the shape's unit (a circle is this far across). */
const PIECE = { big: 1.7, asked: 1.2 };

/**
 * The lesson's board: the shape's name on the left, at the height of the
 * board's middle, and the one thing being shown on the right with the board
 * to itself. A thing stands on a short shelf; the solid piece hangs.
 */
const ONE = {
  word: { x: -1.95, y: 2.42 },
  hindi: { x: -1.95, y: 1.98 },
  x: 1.62,
  shelf: 2.9,
  // Deeper than the shelf: a round thing (an egg, a bowl) may hang over its front edge a little, and be seen.
  fit: { width: 2.3, height: 1.3, depth: 1.1 },
  /** The foot of a thing's name cards: over the tallest thing, with room under the board's top edge for both. */
  nameY: 2.72,
};

/**
 * The checker adds up every model the lesson places, and twice over because
 * the land has sun shadows. This lesson places thirty and shows one.
 */
const TEACH_BUDGET = {
  triangles: 350000,
  drawCalls: 140,
  why: 'All thirty real things for the ten shapes are placed, but a step shows one of them; the checker counts them all at once, and twice over because the land has sun shadows.',
};

const plan = shapePlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = JSON.parse(await fs.readFile(path.join(FONTS_DIR, 'letters-3d.json'), 'utf8'));
const tables = {
  mr: JSON.parse(await fs.readFile(path.join(RAW_DIR, 'translations', 'mr.json'), 'utf8')),
  or: JSON.parse(await fs.readFile(path.join(RAW_DIR, 'translations', 'or.json'), 'utf8')),
};

/** A model stood on a ledge, fitted to `fit`: see tools/lib/shelf.js. */
const thing = (...where) => shelfThing(library, ...where);

/** Room between the letters of a name, as a share of the font size. */
const SPACING = 0.07;
/** How wide a name may be: from just inside the board's left edge to the thing on the right. */
const NAME_WIDTH = 3.15;
/** Noto's cap height, in em: what `letter3d` sizes its letters by. */
const CAP_HEIGHT = 0.714;

/**
 * How tall a name's letters are: as tall as a short word's, or as tall as
 * will let a long one ("RECTANGLE") fit the space beside the shelf.
 */
function letterHeight(word) {
  const em = [...word].reduce((sum, c) => sum + font.glyphs[c].advance / font.unitsPerEm, 0) + SPACING * (word.length - 1);
  return Math.min(0.46, Math.floor(((NAME_WIDTH * CAP_HEIGHT) / em) * 100) / 100);
}

/** One shape as a solid piece, hung on the board. */
const piece = (id, shape, size, x, y, z, more = {}) => ({
  id, build: 'shapepiece', contact: false,
  params: { kind: shape.id, size, color: SHAPE_COLOURS[shape.id], ...more },
  position: at(x, y, z),
  arrive: 'pop',
});

/* ------------------------------------------------------------ the lesson -- */

/** A line in all four languages: English and Hindi from here, the others from the translation tables. */
function line(say) {
  const script = { hi: say.hi, en: say.en };
  for (const lang of ['mr', 'or']) {
    if (!tables[lang][say.en]) throw new Error(`raw/translations/${lang}.json has no line for "${say.en}"`);
    script[lang] = tables[lang][say.en];
  }
  return script;
}

async function teach() {
  const file = lessonFile('eng-nur-shapes');
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  // A step that `content:timing` lengthened to fit its clip keeps that length.
  const timed = new Map(old.steps.map((step) => [step.script.en, step.duration]));

  const mid = plan.bottom + plan.height / 2;
  const objects = [
    { id: 'shelf', build: 'easelshelf', contact: false, params: { width: ONE.shelf }, position: at(ONE.x, plan.shelf.y, BOARD_Z) },
    {
      id: 'helloWord', build: 'letter3d', contact: false, castShadow: false,
      params: { char: HELLO.word, height: 0.72, depth: 0.16, drop: 3, color: SHAPE_COLOURS.square, float: false, shadow: false, spacing: SPACING },
      position: at(0, mid - 0.05, BOARD_Z + 0.2),
    },
    {
      id: 'helloHindi', build: 'glyph', contact: false, castShadow: false,
      params: { char: HELLO.hindi, height: 0.5, card: '#fff3b0' },
      position: at(0, mid - 0.62, BOARD_Z + 0.1),
      arrive: 'pop',
    },
  ];
  const steps = [];
  const step = (say, length, more) => {
    steps.push({
      duration: Math.max(length, timed.get(say.en) ?? 0),
      script: line(say),
      audio: `eng-nur-shapes-s${String(steps.length + 1).padStart(2, '0')}.mp3`,
      ...more,
    });
  };

  // "Hello kids!": the board says what today is about, and nothing else is on it.
  step(HELLO.say, LENGTH.hello, { show: ['helloWord', 'helloHindi'] });

  for (const shape of SHAPES) {
    const { id } = shape;
    const name = cap(id);
    const heading = [`word${name}`, `hindi${name}`];

    objects.push(piece(`big${name}`, shape, PIECE.big, ONE.x, mid, BOARD_Z, { trace: true }));
    objects.push({
      id: `word${name}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: shape.word, height: letterHeight(shape.word), depth: 0.12, drop: 3, color: SHAPE_COLOURS[id], float: false, shadow: false, spacing: SPACING },
      position: at(ONE.word.x, ONE.word.y, BOARD_Z + 0.2),
    });
    objects.push({
      id: `hindi${name}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: shape.hindi, height: 0.4, card: '#fff3b0' },
      position: at(ONE.hindi.x, ONE.hindi.y, BOARD_Z + 0.1),
      arrive: 'pop',
    });

    // "This is a circle": the shape itself, and its name.
    step(shape.say, LENGTH.shape, { show: [...heading, `big${name}`] });

    // "This is a clock. The clock is a circle.": one real thing, named, under the shape's name.
    for (const t of shape.things) {
      const thingId = `${id}_${t.id}`;
      objects.push({
        ...thing(thingId, t, ONE.x, plan.shelf.y, BOARD_Z + plan.thingZ, ONE.fit),
        name: t.name,
        // Over the thing, at one height for all thirty, so the eye learns where the name is.
        labelAt: at(ONE.x, ONE.nameY, BOARD_Z + plan.thingZ),
        // The ring is for picking one thing out of several. There is one.
        ring: 0.01,
      });
      step(t.say, LENGTH.thing, { highlight: thingId, show: [...heading, 'shelf', thingId] });
    }
  }

  const lesson = {
    id: old.id,
    template: 'identify',
    stage: 'shapeland',
    notes:
      'Ten shapes on the board in shape land, one thing at a time, the way a teacher holds up picture cards. ' +
      '"Hello kids!" first. Then for each shape: the shape as a big solid piece with a bead running round its edge ' +
      '("This is a circle."), and after it three real things of that shape, one after another, each alone on the ' +
      'shelf with its name over it ("This is a clock. The clock is a circle."). The shape\'s name stays up on the ' +
      'left in solid letters and in Hindi all the while. Every shape keeps one colour all through. ' +
      'Words and layout both come from `npm run content:shapes` (tools/build/shapes.js): change them there.',
    budget: TEACH_BUDGET,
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

  const objects = [];
  const steps = ROUNDS.map((round, r) => {
    const show = [];
    let answer = null;

    round.shapes.forEach((id, i) => {
      const object = round.things
        // Real things, on a shelf right across the board.
        ? thing(`r${r + 1}_${id}`, round.things[id], plan.potX[i], plan.wide.y, BOARD_Z + plan.thingZ, plan.wideFit)
        // Pieces, hung in a row, each in the colour it had in the lesson.
        : piece(`r${r + 1}${cap(id)}`, byId[id], PIECE.asked, plan.potX[i], plan.bottom + plan.height / 2, BOARD_Z);
      objects.push(object);
      show.push(object.id);
      if (id === round.answer) answer = object.id;
    });

    if (round.things) {
      objects.push({ id: `r${r + 1}shelf`, build: 'easelshelf', contact: false, params: { width: plan.wide.width }, position: at(plan.wide.x, plan.wide.y, BOARD_Z) });
      show.unshift(`r${r + 1}shelf`);
    }

    return { ...old.steps[r], show, answer };
  });

  const lesson = {
    id: old.id,
    template: 'sort',
    stage: 'shapeland',
    notes:
      'The check for the shapes lesson, on the same board. Rounds one and two offer four solid pieces, each in the ' +
      'colour it had in the lesson. Round three offers real things instead, so the shape has to be found in a thing ' +
      'and no colour gives it away. Laid out by `npm run content:shapes` (tools/build/shapes.js).',
    ...(old.budget ? { budget: old.budget } : {}),
    objects,
    steps,
  };
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}

await teach();
await check();
