#!/usr/bin/env node
/**
 * Lay the "camp in the snow" lesson out on the snow field.
 *
 *   node tools/build/snowcamp.js     rewrites app/lessons/evs-ukg-snow-camp.json
 *
 * The snow field under the mountains (app/stages/snowcamp.json). "Hello
 * kids! We are in the snowy mountains…" first, over the empty snow. Then ONE
 * thing of the camp at a time stands alone on the snow in front of the child,
 * with its name over it in solid letters and in Hindi, while the voice says
 * what it is: the tent, the fire, the pine tree, the snowman, the igloo. The
 * last step is the whole camp together, each thing in its own place.
 *
 * The sun is low and to the side, so each thing throws a clear dark shadow
 * across the snow: that shadow is what says it stands on the snow.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (evs-ukg-snow-camp-s03.mp3). Steps 2 to 6 say exactly what the lesson has
 * always said, in the same order, so their clips are the old ones. Step 1 is
 * the old first line with "Hello kids!" before it, and step 7 is new.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, n3 } from '../lib/shelf.js';

const LESSON = 'evs-ukg-snow-camp';
const STAGE = 'snowcamp';

/** A name over a thing: how far over it the Hindi card hangs, how tall the card is, the room between card and word, and the most a word may measure. */
const NAME = { over: 0.32, card: 0.5, gap: 0.14, most: 0.66, widest: 4.6 };

/** "Hello kids!": the name of the place, over the empty snow, with the mountains behind it. */
const HELLO = {
  word: 'SNOWY MOUNTAINS', hindi: 'बर्फ़ीले पहाड़', color: '#c2185b',
  // Where the Hindi card's foot is, and how far off the title hangs.
  y: 2.7, z: -7, widest: 7.6,
  say: { en: 'Hello kids! We are in the snowy mountains. There is snow all around us.', hi: 'नमस्ते बच्चो! हम बर्फ़ीले पहाड़ों में हैं। चारों तरफ़ बर्फ़ है।' },
};

/**
 * The five things of the camp, in the order the lesson has always had.
 * `alone` is where a thing stands when it is the one being shown: in the
 * middle, as near as its size lets it be seen whole. `camp` is its place in
 * the camp of the last step. `tall` is how high it stands, for hanging its
 * name; `turn` is how it is turned, in degrees; `sink` is how far it is let
 * down into the snow, in metres.
 */
const THINGS = [
  {
    key: 'tent', word: 'TENT', hindi: 'तंबू', color: '#e8590c',
    model: 'realtent', scale: 1.3, turn: 302,
    alone: [0, -5.2], camp: [-3.1, -5.7],
    say: { en: 'This is our tent. We sleep inside it.', hi: 'यह हमारा तंबू है। हम इसमें सोते हैं।' },
  },
  {
    key: 'fire', word: 'FIRE', hindi: 'आग', color: '#d42a20',
    build: 'campfire', params: { radius: 0.58 }, tall: 1.2,
    alone: [0, -3.5], camp: [0.2, -3.9],
    say: { en: 'This is the fire. It keeps us warm.', hi: 'यह आग है। यह हमें गरम रखती है।' },
  },
  {
    key: 'pinetree', word: 'PINE TREE', hindi: 'देवदार', color: '#12863a',
    model: 'realfir', scale: 0.52, turn: 0,
    alone: [0, -6.4], camp: [1.3, -9.6],
    say: { en: 'This is a pine tree, with snow on its branches.', hi: 'यह देवदार का पेड़ है। इस पर बर्फ़ जमी है।' },
  },
  {
    key: 'snowman', word: 'SNOWMAN', hindi: 'स्नोमैन', color: '#7b2fb5',
    model: 'realsnowman', scale: 1, turn: 0, campTurn: -24,
    alone: [0, -3.5], camp: [2.7, -4.7],
    say: { en: 'And look what we made — a snowman!', hi: 'और यह हमने बनाया — स्नोमैन!' },
  },
  {
    key: 'igloo', word: 'IGLOO', hindi: 'इग्लू', color: '#00695c',
    model: 'realigloo', scale: [0.62, 0.8, 0.62], turn: 25, campTurn: -30,
    // The model stands on a square slab of snow of its own, which lies on our snow like a mat: sunk just under the floor.
    sink: 0.15,
    alone: [0, -5.9], camp: [5.6, -7.2],
    say: { en: 'This is an igloo. It is a house made of snow blocks. In very cold places, people stay warm inside it.', hi: 'यह इग्लू है। यह बर्फ़ के टुकड़ों से बना घर है। बहुत ठंडी जगहों में लोग इसके अंदर गरम रहते हैं।' },
  },
];

/** The last step: the whole camp, under its name. */
const CAMP = {
  word: 'SNOW CAMP', hindi: 'बर्फ़ में कैंप', color: '#c2185b',
  // High enough that the pine at the back of the camp is under the name, not behind it.
  y: 3.75, z: -7, widest: 5.6,
  say: { en: 'A tent, a fire, a pine tree, a snowman and an igloo. This is our camp in the snow!', hi: 'तंबू, आग, देवदार का पेड़, स्नोमैन और इग्लू। यह है बर्फ़ में हमारा कैंप!' },
};

/**
 * How long a step stays up, in milliseconds; `content:timing` lengthens any
 * its clip outlasts, and a step the lesson always had keeps the time it had.
 */
const LENGTH = { hello: 9500, thing: 7500, camp: 11000 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the field has sun shadows. Each thing is placed twice (alone, and in the
 * camp of the last step) but no step shows both. See `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 190,
  distinctProps: 4,
  why:
    'Each of the five things is placed twice: once alone in the middle for its own step, and once in its place in the camp for the last step; no step shows both, but the checker counts both, and twice over because the snow field has sun shadows. ' +
    'The field itself is seven snow mountains, eight firs near enough to throw a shadow and forty far ones: a camp in the mountains is a camp among firs under peaks, and none of them can be left out without it becoming a white floor.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const ids = (list) => list.map((made) => made.id);

/** A name in the air: the word in solid letters, and its Hindi on a card under it, the card's foot at `y`. */
function name(key, { word, hindi, color }, x, y, z, widest = NAME.widest) {
  // The letters have no space among them, so two words are two sets of letters side by side.
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const GAP = 0.5;
  const words = word.split(' ');
  const perMetre = words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1);
  const height = Math.min(NAME.most, Math.floor((widest / perMetre) * 100) / 100);
  let left = -(perMetre * height) / 2;
  const letters = words.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: 0.24, drop: 3, color, float: true, shadow: false, spacing: SPACING },
      position: at(x + middle, y + NAME.card + NAME.gap, z),
    };
  });
  return [
    ...letters,
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: NAME.card, card: '#fff3b0' },
      position: at(x, y, z),
      arrive: 'pop',
    },
  ];
}

/** One thing standing on the snow at `x z`, and how high it stands. */
function stand(id, thing, [x, z], turn) {
  const sink = thing.sink ?? 0;
  const object = { id, position: at(x, -sink, z), arrive: 'pop' };
  // The dark patch under a thing lies at its foot, which for a sunk thing is under the snow.
  if (sink) object.contact = false;
  let tall = thing.tall;
  if (thing.build) {
    object.build = thing.build;
    object.params = thing.params;
  } else {
    const size = library[thing.model];
    if (!size) throw new Error(`${thing.model} is not in the library`);
    const [sx, sy, sz] = [].concat(thing.scale).length === 3 ? thing.scale : [thing.scale, thing.scale, thing.scale];
    object.model = thing.model;
    object.scale = at(sx, sy, sz);
    tall = size.height * sy - sink;
  }
  if (turn) object.rotation = `0 ${n3(turn)} 0`;
  return { object, tall };
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];

// "Hello kids! We are in the snowy mountains.": the name of the place over the empty snow.
const hello = name('Hello', HELLO, 0, HELLO.y, HELLO.z, HELLO.widest);
objects.push(...hello);
step(HELLO.say, LENGTH.hello, { show: ids(hello) });

// "This is our tent.": the one thing, alone on the snow, under its name.
for (const thing of THINGS) {
  const { object, tall } = stand(thing.key, thing, thing.alone, thing.turn);
  const named = name(cap(thing.key), thing, thing.alone[0], tall + NAME.over, thing.alone[1]);
  objects.push(object, ...named);
  step(thing.say, LENGTH.thing, { show: [object.id, ...ids(named)] });
}

// "This is our camp in the snow!": all five, each in its own place.
const camp = THINGS.map((thing) => stand(`${thing.key}Camp`, thing, thing.camp, thing.campTurn ?? thing.turn).object);
const campName = name('Camp', CAMP, 0, CAMP.y, CAMP.z, CAMP.widest);
objects.push(...camp, ...campName);
step(CAMP.say, LENGTH.camp, { show: [...ids(camp), ...ids(campName)] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'A camp in the snow, on the snow field under the mountains. "Hello kids! We are in the snowy mountains…" first, over the empty snow. ' +
    'Then one thing at a time stands alone on the snow in front of the child, with its name over it in solid letters and in Hindi, while the voice says what it is: the tent, the fire, the pine tree, the snowman, the igloo. ' +
    'The last step is the whole camp together, each thing in its own place. The sun is low and to the side, so everything throws a clear dark shadow across the snow. ' +
    'Steps 2 to 6 say what the lesson has always said, so their clips are the old ones; step 1 is the old first line with "Hello kids!", and step 7 is new. ' +
    'Laid out by tools/build/snowcamp.js on app/stages/snowcamp.json (a copy of the snow field, which the snow demo also uses and so is left alone): change words and places there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
