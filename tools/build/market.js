#!/usr/bin/env node
/**
 * Lay the market lesson out in the market of two shops.
 *
 *   node tools/build/market.js     rewrites app/lessons/evs-lkg-market.json
 *
 * The place is a village market with two shops side by side
 * (app/stages/bazaar.json): the fruit shop to the child's left and the
 * vegetable shop to their right, each with its own table in front. "Hello
 * kids!", then the fruit shop and what it sells, one kind of fruit at a time
 * on the fruit shop's table, and then the vegetable shop and what it sells,
 * on the vegetable shop's table. So a fruit is always seen AT the fruit shop
 * and a vegetable at the vegetable shop, which is what the lesson is about.
 *
 * The voice says "apples", not "an apple", so three of each lie on the table:
 * round things in a little heap, as a shopkeeper heaps them, and long things
 * in a row. A shop's table that is not being talked about keeps its bowl of
 * fruit or its basket of vegetables on it: a shop is never empty.
 *
 * The nine sentences are the lesson's old ones; only the first has changed,
 * to greet the class ("Hello kids! This is the market…"), so the other eight
 * keep their recorded voice. The words are written HERE, in English and Hindi
 * (`say`); Marathi and Odia come from raw/translations/. A clip is named
 * after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { bazaarPlan } from '../../app/src/builders/bazaar-plan.js';
import { FRUIT_COLOURS } from '../../app/src/builders/fruit-plan.js';
import { VEG_COLOURS } from '../../app/src/builders/veg-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, n3, shelfThing } from '../lib/shelf.js';

const LESSON = 'evs-lkg-market';

/** The step that says hello: the lesson's title over the lane between the two shops. */
const HELLO = {
  word: 'MARKET', hindi: 'बाज़ार', color: '#b5173f',
  say: { en: 'Hello kids! This is the market. This is where we buy things.', hi: 'नमस्ते बच्चो! यह बाज़ार है। यहाँ हम चीज़ें ख़रीदते हैं।' },
};

/**
 * The two shops, and what each sells, in the order the lesson says them.
 *
 * A shop's `say` and each thing's `say` are the old sentences, word for word.
 * `size` is how long one fruit's longest side is on the table, in metres (far
 * bigger than life, as in the fruit market); `heap` things lie two below and
 * one on top, the others (the brinjals, which stand on end) stand three in a
 * row; `tilt` tips a thing that lies flat up to face the child.
 */
const SHOPS = [
  {
    side: 'fruit', word: 'FRUIT SHOP', hindi: 'फल की दुकान', color: '#d9682b',
    say: { en: 'This is the fruit shop.', hi: 'यह फल की दुकान है।' },
    sells: [
      {
        id: 'apple', model: 'realapple', word: 'APPLES', hindi: 'सेब', color: FRUIT_COLOURS.apple, size: 0.86, heap: true,
        say: { en: 'Here there are apples…', hi: 'यहाँ सेब मिलते हैं…' },
      },
      {
        id: 'banana', model: 'realbanana', word: 'BANANAS', hindi: 'केले', color: FRUIT_COLOURS.banana, size: 1.02, tilt: 65, heap: true,
        say: { en: '…bananas…', hi: '…केले…' },
      },
      {
        id: 'orange', model: 'realorange', word: 'ORANGES', hindi: 'संतरे', color: FRUIT_COLOURS.orange, size: 0.86, heap: true,
        say: { en: '…and oranges.', hi: '…और संतरे।' },
      },
    ],
  },
  {
    side: 'veg', word: 'VEGETABLE SHOP', hindi: 'सब्ज़ी की दुकान', color: '#2f8f1f',
    say: { en: 'This is the vegetable shop.', hi: 'यह सब्ज़ी की दुकान है।' },
    sells: [
      {
        id: 'tomato', model: 'realtomato2', word: 'TOMATOES', hindi: 'टमाटर', color: VEG_COLOURS.tomato, size: 0.98, heap: true,
        say: { en: 'Here there are tomatoes…', hi: 'यहाँ टमाटर…' },
      },
      {
        id: 'brinjal', model: 'realbrinjal2', word: 'BRINJALS', hindi: 'बैंगन', color: VEG_COLOURS.brinjal, size: 1.35,
        say: { en: '…brinjals…', hi: '…बैंगन…' },
      },
      {
        id: 'cabbage', model: 'realcabbage', word: 'CABBAGES', hindi: 'पत्तागोभी', color: VEG_COLOURS.cabbage, size: 0.92, heap: true,
        say: { en: '…and cabbages.', hi: '…और पत्तागोभी मिलती है।' },
      },
    ],
  },
];

/** What stands on the fruit shop's table when nothing is being named there: a bowl of mixed fruit. */
const BOWL = { model: 'realfruitbowl', size: 1.9 };

/**
 * And on the vegetable shop's table: the farm's basket with six vegetables
 * heaped in it (as in tools/build/vegetables.js). `in` is where a vegetable
 * sits in the heap: metres right of the basket's middle, above its rim, and
 * towards the child; `lean` tips it over.
 */
const BASKET = {
  model: 'realbasketlight', wide: 1.35,
  heap: [
    { id: 'Cabbage', model: 'realcabbage', size: 0.72, in: [0.04, -0.18, -0.13] },
    { id: 'Pumpkin', model: 'realpumpkin', size: 0.6, in: [-0.36, -0.14, 0.09] },
    { id: 'Brinjal', model: 'realbrinjal2', size: 0.8, in: [0.41, -0.27, -0.11], lean: -22 },
    { id: 'Carrot', model: 'realcarrot2', size: 0.9, in: [-0.32, -0.25, -0.27], lean: 24 },
    { id: 'Tomato', model: 'realtomato2', size: 0.42, in: [0.29, -0.02, 0.23] },
    { id: 'Onion', model: 'realredonion', size: 0.42, in: [-0.07, -0.05, 0.32] },
  ],
};

/**
 * What lies on the two small shops' tables either side of the child, in a row
 * along each table: oranges to the left, pumpkins and onions to the right.
 * They are there from the start and in every step, so a child who looks to
 * the side sees a shop with something on it and not a bare table. `size` is
 * metres across. None throws a sun shadow: each lies under a sunshade.
 */
const STOCK = {
  left: [
    { model: 'realorange', size: 0.5 }, { model: 'realorange', size: 0.5 }, { model: 'realorange', size: 0.5 },
    { model: 'realorange', size: 0.5 }, { model: 'realorange', size: 0.5 },
  ],
  right: [
    { model: 'realpumpkin', size: 0.62 }, { model: 'realredonion', size: 0.4 }, { model: 'realpumpkin', size: 0.62 },
    { model: 'realredonion', size: 0.4 }, { model: 'realpumpkin', size: 0.62 },
  ],
};
/** Metres from one thing on a side table to the next. */
const STOCK_GAP = 0.52;

/**
 * How three of a thing are laid. Each of the three falls from a different
 * height and so lands at a different moment: three things landing as one
 * look glued together.
 */
const FALLS = [
  { how: 'fall', from: 1.2, duration: 0.6 },
  { how: 'fall', from: 1.5, duration: 0.8 },
  { how: 'fall', from: 1.9, duration: 1.0 },
];
/** Each of three round things is turned a different way, so they are three apples and not one apple three times. */
const TURNED = [0, 140, -75];
/** How far up the one on top of a heap rests, as a share of a thing's height: a little less than a ball on two balls, so it sits in the dip and does not hover. */
const RISE = 0.8;
/** Room between things in a row, as a share of one's width. */
const ROW_GAP = 0.08;

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 9000, shop: 7000, thing: 6000 };

/**
 * The checker counts every model placed at once, and twice over for those
 * that throw a sun shadow. The market also needs six models where a place is
 * allowed four: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 6,
  why:
    'Three each of six fruits and vegetables, a bowl of fruit and a basket of vegetables are placed, but a step shows three things and the bowl or the basket (and the few oranges and pumpkins on the side tables); the checker counts them all at once, and twice over because the market has sun shadows. ' +
    'Six models stand in the market (table, stall, fruit cart, vegetable rack, sunshade, palm) where a place is allowed four: the lesson is about two shops that sell different things, ' +
    'so the fruit shop needs its cart and the vegetable shop its rack. The six together are under 3 MB, and four of them are the fruit market\'s own.',
};

const plan = bazaarPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/**
 * A shop's sign. The shops stand to either side of straight ahead, and solid
 * letters seen from one side show their thickness beside their face: at the
 * usual thickness every stroke was doubled and the word could not be read. So
 * a shop's letters are thin, less than half as thick as the title's, which is
 * seen square on. (Turning the sign to face the child was tried: it reads
 * well in the headset, but on the teacher's flat screen a sign turned away
 * from the picture's own plane slopes like a falling plank.)
 */
const THIN = 0.1;
/** Two words on one line ("FRUIT SHOP") are each moved this far from the other: seen from the side, the gap between them closes up. */
const APART = 0.07;
const thin = (make) => (...args) => {
  const parts = make(...args);
  const words = parts.filter((part) => part.build === 'letter3d');
  return parts.map((part) => {
    if (part.build !== 'letter3d') return part;
    const [x, y, z] = part.position.split(' ').map(Number);
    const out = words.length > 1 ? (part === words[0] ? -APART : part === words[words.length - 1] ? APART : 0) : 0;
    return { ...part, position: at(x + out, y, z), params: { ...part.params, depth: THIN } };
  });
};
const signFor = {
  fruit: thin(signs(font, plan.fruit)),
  veg: thin(signs(font, plan.veg)),
  title: signs(font, plan.title),
};

/** Three of one thing on a shop's table: a heap of two and one, or a row of three. */
function three(side, thing) {
  const { stand, deep } = plan[side];
  const fit = { width: thing.size, height: thing.size, depth: deep };
  const made = (i, right, up) => {
    const { ring, ...stood } = shelfThing(library, `${thing.id}${i + 1}`, thing, stand.x + right, stand.top + up, stand.z, fit);
    if (!thing.tilt) stood.rotation = `0 ${TURNED[i]} 0`;
    // Only the things on the table itself stand on something: the dark patch under the one on top would hang in the air.
    if (up) stood.contact = false;
    return { ...stood, arrive: FALLS[i] };
  };
  const size = library[thing.model];
  const grown = Number(shelfThing(library, 'measure', thing, 0, 0, 0, fit).scale.split(' ')[0]);
  const wide = size.width * grown;
  if (thing.heap) {
    const tall = size.height * grown;
    return [made(0, -wide * 0.49, 0), made(1, wide * 0.49, 0), made(2, 0, tall * RISE)];
  }
  const step = wide * (1 + ROW_GAP);
  return [made(0, -step, 0), made(1, 0, 0), made(2, step, 0)];
}

/** The bowl of fruit on the fruit shop's table. It is there when the lesson opens, so it does not arrive. */
function bowl() {
  const { stand, deep } = plan.fruit;
  const { ring, arrive, ...stood } = shelfThing(library, 'bowl', BOWL, stand.x, stand.top, stand.z, { width: BOWL.size, height: BOWL.size, depth: deep * 1.6 });
  return [stood];
}

/** The basket on the vegetable shop's table with its heap of vegetables. It does not arrive either. */
function basketful() {
  const { stand } = plan.veg;
  const basket = library[BASKET.model];
  const grown = BASKET.wide / basket.width;
  const rim = stand.top + basket.height * grown;
  const things = [{ id: 'basket', model: BASKET.model, position: at(stand.x, stand.top, stand.z), scale: at(grown, grown, grown) }];
  for (const veg of BASKET.heap) {
    const size = library[veg.model];
    if (!size) throw new Error(`${veg.model} is not in the library`);
    const k = Number(n3(veg.size / Math.max(size.width, size.height, size.depth)));
    const [right, up, near] = veg.in;
    const thing = { id: `basket${veg.id}`, model: veg.model, contact: false, position: at(stand.x + right, rim + up, stand.z + near), scale: at(k, k, k) };
    if (veg.lean) thing.rotation = `0 0 ${veg.lean}`;
    things.push(thing);
  }
  return things;
}

/** The row of things on one of the two side tables. */
function stock(side) {
  const { x, z, top, along } = plan.sides[side];
  return STOCK[side].map((thing, i) => {
    const far = (i - (STOCK[side].length - 1) / 2) * STOCK_GAP;
    const fit = { width: thing.size, height: thing.size, depth: thing.size };
    const { ring, arrive, ...stood } = shelfThing(library, `${side}Stock${i + 1}`, thing, x + along[0] * far, top, z + along[1] * far, fit);
    return { ...stood, rotation: `0 ${TURNED[i % TURNED.length]} 0`, contact: false, castShadow: false };
  });
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: plainStep } = stepsFor(LESSON, tables, old);
const ids = (things) => things.map((one) => one.id);

// What a shop's table shows when the lesson is not naming something on it.
const display = { fruit: bowl(), veg: basketful() };
const other = { fruit: 'veg', veg: 'fruit' };
// The side shops' goods are on their tables in every step.
const sides = [...stock('left'), ...stock('right')];
const step = (say, length, { show }) => plainStep(say, length, { show: [...show, ...ids(sides)] });
const objects = [...display.fruit, ...display.veg, ...sides];

// "Hello kids! This is the market.": the title over the lane, and both shops with their tables full.
{
  const title = signFor.title('Hello', HELLO.word, HELLO.hindi, HELLO.color);
  objects.push(...title);
  step(HELLO.say, LENGTH.hello, { show: ids([...title, ...display.fruit, ...display.veg]) });
}

for (const shop of SHOPS) {
  const idle = ids(display[other[shop.side]]);

  // "This is the fruit shop.": its name over it, and its bowl of fruit on its table.
  const name = signFor[shop.side](cap(shop.side), shop.word, shop.hindi, shop.color);
  objects.push(...name);
  step(shop.say, LENGTH.shop, { show: [...ids(name), ...ids(display[shop.side]), ...idle] });

  for (const thing of shop.sells) {
    // "Here there are apples…": three apples on the fruit shop's table, and APPLES over them.
    const word = signFor[shop.side](cap(thing.id), thing.word, thing.hindi, thing.color);
    const lot = three(shop.side, thing);
    objects.push(...word, ...lot);
    step(thing.say, LENGTH.thing, { show: [...ids(word), ...ids(lot), ...idle] });
  }
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'bazaar',
  notes:
    'A village market with two shops: the fruit shop to the child\'s left and the vegetable shop to their right, each with its own table. ' +
    '"Hello kids! This is the market." first, with the title over the lane between them. Then the fruit shop, and apples, bananas and oranges, three of each on the fruit shop\'s table; ' +
    'then the vegetable shop, and tomatoes, brinjals and cabbages on the vegetable shop\'s table. Each has its name over it in solid letters and in Hindi. ' +
    'The other shop\'s table keeps its bowl of fruit or its basket of vegetables on it meanwhile, and the two small shops either side of the child keep their oranges and pumpkins. ' +
    'Words and layout both come from tools/build/market.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
