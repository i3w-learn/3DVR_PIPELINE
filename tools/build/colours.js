#!/usr/bin/env node
/**
 * Lay the two colour lessons out at the balloon seller's spot in the village fair.
 *
 *   npm run content:colours     rewrites app/lessons/eng-nur-colors.json
 *                               and app/lessons/eng-nur-colors-check.json
 *
 * The lesson is a balloon seller at his bench: "Hello kids!" over a bunch of
 * balloons of every colour, and then, for each of ten colours, four steps.
 * First ONE balloon of that colour on its string, with the colour's name in
 * the air over it in solid letters of that colour ("This is red."). Then
 * three real things of that colour, one after another, each alone on the
 * bench with its own name in front of the bench ("This is a red apple.").
 * The colour's name stays in the air while its three things come and go.
 * There is no board: the place is a village fair (app/stages/melaground.json).
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each thing
 * that is named. Marathi and Odia come from raw/translations/, as they do for
 * every lesson. A clip is named after its step (eng-nur-colors-s07.mp3), so
 * adding or moving a step means its sentence needs a clip under the new
 * name: `node tools/build/carry-clips.js --only eng-nur-colors` moves the
 * ones that are already recorded.
 *
 * The touch game keeps its words, clips and lengths from the lesson file as
 * it stands: to change one of its sentences, edit that file.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { colourPlan } from '../../app/src/builders/colour-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, shelfThing } from '../lib/shelf.js';

/**
 * The ten colours, in the order the lesson says them.
 *
 * `solid` is the colour of the name's letters: deeper than the colour looks
 * on a screen, because the renderer washes a lit colour out. `side` is for a
 * name whose sides must not be the face colour in shade (white). `balloon` is
 * the balloon of that colour: all ten are one party balloon, painted that
 * same `solid` colour (raw/real<colour>balloonlight.meta.json).
 *
 * `say` is the line for the balloon ("This is red."). These ten sentences
 * are the ones the lesson had before it moved to the fair, word for word, so
 * their recordings are kept.
 *
 * `things` are three real things a child knows in that colour, clearest
 * first. `name` is what is written in front of the bench while the thing
 * stands on it; `say` is the line the voice speaks. `tilt` tips a flat thing
 * up to face the child; `yaw` turns a long thing side on; `fit` is for a
 * thing that needs more or less room than the rest. A thing turns slowly all
 * the way round on the bench, so the child sees every side of it; `faces`
 * is for a thing with a face (a cat, a teddy bear), which only swings a
 * little each way, because the back of a cat is not what is being named.
 */
const COLOURS = [
  {
    id: 'red', word: 'RED', hindi: 'लाल', solid: '#cf1414', balloon: 'realredballoonlight',
    say: { en: 'This is red.', hi: 'यह लाल है।' },
    things: [
      { id: 'apple', model: 'realapplewhole', name: { en: 'Apple', hi: 'सेब' }, say: { en: 'This is a red apple.', hi: 'यह लाल सेब है।' } },
      { id: 'strawberry', model: 'realstrawberry', name: { en: 'Strawberry', hi: 'स्ट्रॉबेरी' }, say: { en: 'This is a red strawberry.', hi: 'यह लाल स्ट्रॉबेरी है।' } },
      { id: 'tomato', model: 'realtomato', name: { en: 'Tomato', hi: 'टमाटर' }, say: { en: 'This is a red tomato.', hi: 'यह लाल टमाटर है।' } },
    ],
  },
  {
    id: 'blue', word: 'BLUE', hindi: 'नीला', solid: '#1557d6', balloon: 'realblueballoonlight',
    say: { en: 'This is blue.', hi: 'यह नीला है।' },
    things: [
      { id: 'bucket', model: 'realbucket', name: { en: 'Bucket', hi: 'बाल्टी' }, say: { en: 'This is a blue bucket.', hi: 'यह नीली बाल्टी है।' } },
      { id: 'ball', model: 'realblueball', name: { en: 'Ball', hi: 'गेंद' }, say: { en: 'This is a blue ball.', hi: 'यह नीली गेंद है।' } },
      { id: 'mug', model: 'realmug', name: { en: 'Mug', hi: 'मग' }, say: { en: 'This is a blue mug.', hi: 'यह नीला मग है।' } },
    ],
  },
  {
    id: 'yellow', word: 'YELLOW', hindi: 'पीला', solid: '#e0a800', balloon: 'realyellowballoonlight',
    say: { en: 'This is yellow.', hi: 'यह पीला है।' },
    things: [
      { id: 'banana', model: 'realbanana', tilt: 65, name: { en: 'Banana', hi: 'केला' }, say: { en: 'This is a yellow banana.', hi: 'यह पीला केला है।' } },
      { id: 'lemon', model: 'reallemon', name: { en: 'Lemon', hi: 'नींबू' }, say: { en: 'This is a yellow lemon.', hi: 'यह पीला नींबू है।' } },
      { id: 'mango', model: 'realmango', name: { en: 'Mango', hi: 'आम' }, say: { en: 'This is a yellow mango.', hi: 'यह पीला आम है।' } },
    ],
  },
  {
    id: 'green', word: 'GREEN', hindi: 'हरा', solid: '#0f8a32', balloon: 'realgreenballoonlight',
    say: { en: 'This is green.', hi: 'यह हरा है।' },
    things: [
      { id: 'greenapple', model: 'realgreenapple', name: { en: 'Apple', hi: 'सेब' }, say: { en: 'This is a green apple.', hi: 'यह हरा सेब है।' } },
      { id: 'capsicum', model: 'realcapsicum', name: { en: 'Capsicum', hi: 'शिमला मिर्च' }, say: { en: 'This is a green capsicum.', hi: 'यह हरी शिमला मिर्च है।' } },
      { id: 'cabbage', model: 'realcabbage', name: { en: 'Cabbage', hi: 'पत्ता गोभी' }, say: { en: 'This is a green cabbage.', hi: 'यह हरी पत्ता गोभी है।' } },
    ],
  },
  {
    id: 'orange', word: 'ORANGE', hindi: 'नारंगी', solid: '#e25a00', balloon: 'realorangeballoonlight',
    say: { en: 'This is orange.', hi: 'यह नारंगी है।' },
    things: [
      { id: 'orangefruit', model: 'realorange', name: { en: 'Orange', hi: 'संतरा' }, say: { en: 'This is an orange. Its colour is orange.', hi: 'यह संतरा है। इसका रंग नारंगी है।' } },
      { id: 'carrot', model: 'realcarrot', tilt: 62, name: { en: 'Carrot', hi: 'गाजर' }, say: { en: 'This is an orange carrot.', hi: 'यह नारंगी गाजर है।' } },
      { id: 'pumpkin', model: 'realpumpkin', name: { en: 'Pumpkin', hi: 'कद्दू' }, say: { en: 'This is an orange pumpkin.', hi: 'यह नारंगी कद्दू है।' } },
    ],
  },
  {
    id: 'purple', word: 'PURPLE', hindi: 'बैंगनी', solid: '#7b2fbe', balloon: 'realpurpleballoonlight',
    say: { en: 'This is purple.', hi: 'यह बैंगनी है।' },
    things: [
      { id: 'grapes', model: 'realpurplegrapes', name: { en: 'Grapes', hi: 'अंगूर' }, say: { en: 'These are purple grapes.', hi: 'ये बैंगनी अंगूर हैं।' } },
      { id: 'brinjal', model: 'realeggplant', name: { en: 'Brinjal', hi: 'बैंगन' }, say: { en: 'This is a purple brinjal.', hi: 'यह बैंगनी बैंगन है।' } },
      { id: 'kite', model: 'realpurplekite', faces: true, name: { en: 'Kite', hi: 'पतंग' }, say: { en: 'This is a purple kite.', hi: 'यह बैंगनी पतंग है।' } },
    ],
  },
  {
    id: 'pink', word: 'PINK', hindi: 'गुलाबी', solid: '#e0367f', balloon: 'realpinkballoonlight',
    say: { en: 'This is pink.', hi: 'यह गुलाबी है।' },
    things: [
      { id: 'piggybank', model: 'realpiggybank', faces: true, name: { en: 'Piggy bank', hi: 'गुल्लक' }, say: { en: 'This is a pink piggy bank.', hi: 'यह गुलाबी गुल्लक है।' } },
      { id: 'donut', model: 'realpinkdonut', tilt: 70, name: { en: 'Donut', hi: 'डोनट' }, say: { en: 'This is a pink donut.', hi: 'यह गुलाबी डोनट है।' } },
      { id: 'icelolly', model: 'realpopsicle', name: { en: 'Ice cream', hi: 'आइसक्रीम' }, say: { en: 'This is a pink ice cream.', hi: 'यह गुलाबी आइसक्रीम है।' } },
    ],
  },
  {
    id: 'brown', word: 'BROWN', hindi: 'भूरा', solid: '#6e3f1a', balloon: 'realbrownballoonlight',
    say: { en: 'This is brown.', hi: 'यह भूरा है।' },
    things: [
      { id: 'teddy', model: 'realteddy', faces: true, name: { en: 'Teddy bear', hi: 'टेडी बियर' }, say: { en: 'This is a brown teddy bear.', hi: 'यह भूरा टेडी बियर है।' } },
      { id: 'coconut', model: 'realcoconut', name: { en: 'Coconut', hi: 'नारियल' }, say: { en: 'This is a brown coconut.', hi: 'यह भूरा नारियल है।' } },
      { id: 'basket', model: 'realbasket', name: { en: 'Basket', hi: 'टोकरी' }, say: { en: 'This is a brown basket.', hi: 'यह भूरी टोकरी है।' } },
    ],
  },
  {
    id: 'black', word: 'BLACK', hindi: 'काला', solid: '#1b1b1f', balloon: 'realblackballoonlight',
    say: { en: 'This is black.', hi: 'यह काला है।' },
    things: [
      { id: 'tyre', model: 'realtyre', name: { en: 'Tyre', hi: 'टायर' }, say: { en: 'This is a black tyre.', hi: 'यह काला टायर है।' } },
      { id: 'cat', model: 'realblackcat', faces: true, name: { en: 'Cat', hi: 'बिल्ली' }, say: { en: 'This is a black cat.', hi: 'यह काली बिल्ली है।' } },
      { id: 'buffalo', model: 'realbuffalo', yaw: 90, faces: true, name: { en: 'Buffalo', hi: 'भैंस' }, say: { en: 'This is a black buffalo.', hi: 'यह काली भैंस है।' } },
    ],
  },
  {
    id: 'white', word: 'WHITE', hindi: 'सफ़ेद', solid: '#f6f6f6', side: '#a9b3c4', balloon: 'realwhiteballoonlight',
    say: { en: 'This is white.', hi: 'यह सफ़ेद है।' },
    things: [
      { id: 'milk', model: 'realmilkbottle', name: { en: 'Milk can', hi: 'दूध का डिब्बा' }, say: { en: 'This is a white milk can.', hi: 'यह दूध का सफ़ेद डिब्बा है।' } },
      { id: 'shuttlecock', model: 'realshuttle', name: { en: 'Shuttlecock', hi: 'शटलकॉक' }, say: { en: 'This is a white shuttlecock.', hi: 'यह सफ़ेद शटलकॉक है।' } },
      { id: 'snowman', model: 'realsnowman', faces: true, name: { en: 'Snowman', hi: 'स्नोमैन' }, say: { en: 'This is a white snowman.', hi: 'यह सफ़ेद स्नोमैन है।' } },
    ],
  },
];
const byId = Object.fromEntries(COLOURS.map((c) => [c.id, c]));

/** The step that says hello: the lesson's title in the air, every letter in a colour of its own, and a bunch of balloons. */
const HELLO = {
  word: 'COLOURS', hindi: 'रंग',
  /** The colour of each letter of the title, in order. */
  letters: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'],
  /** The bunch, row by row from the lowest: no two of a kind side by side, and the pale and the dark ones apart. */
  bunch: [['blue', 'yellow', 'pink'], ['green', 'red', 'white', 'purple'], ['orange', 'black', 'brown']],
  say: { en: 'Hello kids! Today we will learn colours.', hi: 'नमस्ते बच्चो! आज हम रंग सीखेंगे।' },
};

/** The card a name is written on: plain off-white, because in this lesson a coloured card would be one more colour. */
const CARD = '#fbf7ee';

/** Seconds a thing takes to turn once round on the bench. */
const TURN = 12;
/** A balloon does not spin on its string: it swings a little each way. */
const SWAY = { period: 7, swing: 16 };
/** And so does a thing with a face. */
const LOOK = { period: 9, swing: 28 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, colour: 5500, thing: 6000 };

/**
 * The touch game: which colours each round offers, and the one it asks for.
 * Rounds one and two are balloons. The last round is real things instead:
 * the same red and green as an apple each, so only the colour tells them apart.
 */
const ROUNDS = [
  { colours: ['red', 'blue', 'yellow', 'green'], answer: 'blue' },
  { colours: ['orange', 'purple', 'pink', 'brown'], answer: 'pink' },
  {
    colours: ['green', 'red', 'purple', 'yellow'],
    answer: 'yellow',
    things: { green: { model: 'realgreenapple' }, red: { model: 'realapplewhole' }, purple: { model: 'realpurplegrapes' }, yellow: { model: 'realbanana', tilt: 65 } },
  },
];

/**
 * The fair has more than four kinds of model in it, and says why once, for
 * both lessons.
 */
const FAIR = {
  distinctProps: 12,
  fair: 'The fair is twelve kinds of model because a fair is many kinds of thing: a bench, a bicycle, a chaat cart, a big tent, a giant wheel and a swing ride, and the other six are the six balloons tied to the bicycle, which are one balloon in six paints. The stalls, the small tents and the houses are each one model drawn many times with one stroke.',
};

/**
 * The checker adds up every model the lesson places, and twice over because
 * the fair has sun shadows. This lesson places fifty and shows one.
 */
const TEACH_BUDGET = {
  triangles: 500000,
  drawCalls: 120,
  distinctProps: FAIR.distinctProps,
  why: 'All thirty real things and the balloons of the ten colours are placed, but a step shows one of them (the first step, a bunch of ten thin balloons); the checker counts them all at once, and twice over because the fair has sun shadows. What the browser really draws in one frame, shadows included, is about 94,000 triangles in 87 strokes at the heaviest step (the bunch) and less at every other. ' + FAIR.fair,
};
const CHECK_BUDGET = {
  triangles: 190000,
  distinctProps: FAIR.distinctProps,
  why: 'The eight balloons and four real things of the three rounds are all placed, but a round shows four of them; the checker counts them all at once, and twice over because the fair has sun shadows. ' + FAIR.fair,
};

const plan = colourPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/** How wide `glyph` makes a card for these words (its own sum, app/src/builders/glyph.js). */
function cardWidth(text, height) {
  const glyphs = [...text].filter((c) => !/[ऺ-ॏॕ-ॗॢॣ़]/.test(c)).length || 1;
  return glyphs === 1 ? height : height * (0.54 * glyphs + 0.4);
}

/** A word in solid letters in the air: they drop in from above and then bob a little. */
const letters = (id, word, height, color, x, y, z, more = {}) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: word, height, depth: 0.24, drop: 3, color, float: true, shadow: false, spacing: SPACING, ...more },
  position: at(x, y, z),
});

/** A word on a card. */
const card = (id, text, height, x, y, z) => ({
  id, build: 'glyph', contact: false, castShadow: false,
  params: { char: text, height, card: CARD },
  position: at(x, y, z),
  arrive: 'pop',
});

/** A colour's name over the bench: the word in solid letters of that colour, and its Hindi on a card under it. */
function sign(colour) {
  const name = cap(colour.id);
  const height = letterHeight(font, colour.word, plan.word.most, plan.word.widest);
  return [
    letters(`word${name}`, colour.word, height, colour.solid, plan.stand.x, plan.word.y, plan.word.z, colour.side ? { side: colour.side } : {}),
    card(`hindi${name}`, colour.hindi, plan.hindi.height, plan.stand.x, plan.hindi.y, plan.hindi.z),
  ];
}

/** The title: one letter to an object, so that each can have a colour of its own. They land one after another. */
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
    return letters(`title${i + 1}`, c, height, byId[HELLO.letters[i]].solid, plan.stand.x + x, plan.word.y, plan.word.z, { wait: i * 0.12 });
  });
  objects.push(card('hindiHello', HELLO.hindi, plan.hindi.height, plan.stand.x, plan.hindi.y, plan.hindi.z));
  return objects;
}

/**
 * Balloons on their strings, all tied at one place on the bench.
 *
 * `knots` says where each balloon's knot floats, from where the strings are
 * tied: `{ id, colour, x, y, z }`. Returns the balloons and, last, the one
 * object that is all their strings.
 */
function tied(id, tall, knots, tie = { x: plan.stand.x, z: plan.stand.z }) {
  const grown = (model) => Math.round((tall / library[model].height) * 100) / 100;
  const balloons = knots.map((knot, i) => {
    const { balloon: model } = byId[knot.colour];
    const scale = grown(model);
    return {
      id: knot.id, model,
      position: at(tie.x + knot.x, plan.stand.top + knot.y, tie.z + knot.z),
      // Each is turned a different way, so the glint of the sun is not in the same place on all of them.
      rotation: `0 ${(i * 67) % 360} 0`,
      scale: at(scale, scale, scale),
      contact: false,
      arrive: 'pop',
      turn: { ...SWAY, period: SWAY.period + (i % 3) },
    };
  });
  const strings = {
    id, build: 'balloonstrings', contact: false, castShadow: false,
    params: { ends: knots.map((knot) => at(knot.x, knot.y, knot.z)).join(', ') },
    position: at(tie.x, plan.stand.top, tie.z),
  };
  return [...balloons, strings];
}

/** One thing stood on the bench, grown or shrunk to the room the plan gives a thing. */
function onStand(id, thing, x = plan.stand.x, fit = plan.fit) {
  const room = { ...fit, ...(thing.fit ?? {}) };
  const { ring, ...stood } = shelfThing(library, id, thing, x, plan.stand.top, plan.stand.z, room);
  return stood;
}

/** The name of the thing on the bench, in front of the bench: English on the left, Hindi on the right. */
function label(id, name) {
  const { y, z, height, gap } = plan.label;
  const en = cardWidth(name.en, height);
  const hi = cardWidth(name.hi, height);
  const left = plan.stand.x - (en + gap + hi) / 2;
  return [
    card(`${id}En`, name.en, height, left + en / 2, y, z),
    card(`${id}Hi`, name.hi, height, left + en + gap + hi / 2, y, z),
  ];
}

/* ------------------------------------------------------------ the lesson -- */

async function teach() {
  const file = lessonFile('eng-nur-colors');
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  const objects = [...title()];
  const { steps, add: step } = stepsFor('eng-nur-colors', tables, old);

  // "Hello kids!": the title, and a bunch of balloons of every colour tied to the middle of the bench.
  const { apart, rise, row } = plan.bunch;
  const knots = HELLO.bunch.flatMap((colours, r) =>
    colours.map((colour, k) => ({
      id: `bunch${cap(colour)}`, colour,
      x: (k - (colours.length - 1) / 2) * apart,
      y: rise + r * row,
      // Each row a little behind the one under it, so the bunch leans back as a bunch does.
      z: 0.12 - r * 0.14,
    })),
  );
  objects.push(...tied('bunchStrings', plan.bunch.tall, knots));
  step(HELLO.say, LENGTH.hello, { show: objects.map((o) => o.id) });

  for (const colour of COLOURS) {
    const { id } = colour;
    const name = cap(id);
    const heading = [`word${name}`, `hindi${name}`];
    objects.push(...sign(colour));

    // "This is red.": one balloon of that colour on its string, and the colour's name over it.
    const one = tied(`string${name}`, plan.balloon.tall, [{ id: `balloon${name}`, colour: id, x: 0, y: plan.balloon.rise, z: 0 }]);
    objects.push(...one);
    step(colour.say, LENGTH.colour, { show: [...heading, ...one.map((o) => o.id)] });

    // "This is a red apple.": one real thing of that colour on the bench, named, under the colour's name.
    for (const t of colour.things) {
      const thingId = `${id}_${t.id}`;
      // It drops onto the bench from a little way up, and then turns slowly, so the child sees all round it
      // (a thing with a face only looks from side to side).
      objects.push({ ...onStand(thingId, t), arrive: { how: 'fall', from: 1.2, duration: 0.8 }, turn: t.faces ? LOOK : TURN });
      const cards = label(thingId, t.name);
      objects.push(...cards);
      step(t.say, LENGTH.thing, { show: [...heading, thingId, ...cards.map((c) => c.id)] });
    }
  }

  const lesson = {
    id: old.id,
    template: 'identify',
    stage: 'melaground',
    notes:
      'Ten colours at the balloon seller\'s spot in a village fair, one thing at a time. "Hello kids!" first, under the word COLOURS ' +
      'with every letter in a colour of its own, over a bunch of balloons of all ten colours. Then for each colour: one balloon of ' +
      'that colour on its string over the seller\'s bench, with the colour\'s name in the air in solid letters of that colour and in Hindi ' +
      '("This is red."), and after it three real things of that colour, one after another, each alone on the bench with its own name ' +
      'in front of the bench ("This is a red apple."). The colour\'s name stays in the air all the while. ' +
      'Words and layout both come from `npm run content:colours` (tools/build/colours.js): change them there.',
    budget: TEACH_BUDGET,
    // The lesson runs on into its game: touch the colour that is asked for.
    next: 'eng-nur-colors-check',
    objects,
    steps,
  };
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}

/* ------------------------------------------------------------- the check -- */

async function check() {
  const file = lessonFile('eng-nur-colors-check');
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  if (old.steps.length !== ROUNDS.length) throw new Error(`eng-nur-colors-check has ${old.steps.length} steps; this lays out ${ROUNDS.length}`);

  // Four places in a row along the bench.
  const { apart, tall, rise, fit } = plan.row;
  const across = (i) => (i - 1.5) * apart;

  const objects = [];
  const steps = ROUNDS.map((round, r) => {
    let placed;
    let answer;

    if (round.things) {
      // Real things, stood in a row along the bench.
      placed = round.colours.map((id, i) => ({
        ...onStand(`r${r + 1}_${id}`, round.things[id], plan.stand.x + across(i), fit),
        // The ring that answers a touch, in metres: round the thing, and clear of its neighbours.
        ring: 0.3,
      }));
      answer = `r${r + 1}_${round.answer}`;
    } else {
      // Balloons, floating in a row over the bench, their four strings tied at its middle.
      placed = tied(`r${r + 1}Strings`, tall, round.colours.map((id, i) => ({ id: `r${r + 1}${cap(id)}`, colour: id, x: across(i), y: rise, z: 0 })))
        .map((object) => (object.model ? { ...object, ring: 0.26 } : object));
      answer = `r${r + 1}${cap(round.answer)}`;
    }

    objects.push(...placed);
    return { ...old.steps[r], show: placed.map((o) => o.id), answer };
  });

  const lesson = {
    id: old.id,
    template: 'sort',
    stage: 'melaground',
    notes:
      'The touch game for the colours lesson, at the balloon seller\'s bench in the same fair. Rounds one and two float four balloons ' +
      'in a row over the bench, and the child touches the one whose colour is asked for. Round three stands four real things there ' +
      'instead (a green apple, a red apple, purple grapes, a banana), so the colour has to be found on a thing and not only ' +
      'on a balloon. Laid out by `npm run content:colours` (tools/build/colours.js).',
    budget: CHECK_BUDGET,
    objects,
    steps,
  };
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}

await teach();
await check();
