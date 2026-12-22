#!/usr/bin/env node
/**
 * Lay sink and float out by the pond.
 *
 *   node tools/build/sinkfloat.js     rewrites app/lessons/gk-ukg-sink-float.json
 *
 * The lesson is a clear tub of water on a low wooden stand on the grass by a
 * pond (app/stages/pondside.json). "Hello kids!", then "This is a tub of
 * water", then four real things dropped in ONE at a time: the apple falls,
 * goes under, and bobs back up to lie on the top; the egg falls and goes
 * slowly down to the bottom; then the coconut (floats) and the spoon (sinks).
 * Over the tub hangs what it did, FLOATS or SINKS, in solid letters and in
 * Hindi. Last, all four are dropped in together and each finds its own place:
 * two on the top, two on the bottom.
 *
 * The tub is drawn, and clear (`glasstub`, app/src/builders/tubwater.js),
 * because "it sinks" and "it floats" are about WHERE in the water a thing
 * ends up: the child has to see into the water from the side. The things are
 * real models, about five times their real size so an egg can be seen from
 * three metres; they keep their sizes relative to each other.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. The five sentences the lesson always
 * had are kept word for word, so their recorded clips still fit; the hello
 * and the last line are new. A clip is named after its step, and the hello
 * now comes first, so every clip's number has moved up by one.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { INK, ids, signs, sky, thing } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-ukg-sink-float';

const HELLO = { en: 'Hello kids! Today we will play with water.', hi: 'नमस्ते बच्चो! आज हम पानी से खेलेंगे।' };
const TUB = { word: 'TUB', hindi: 'टब', say: { en: 'This is a tub of water. Let us see what floats and what sinks.', hi: 'यह पानी का टब है। देखें क्या तैरता है, क्या डूबता है।' } };

const FLOATS = { word: 'FLOATS', hindi: 'तैरता है', color: INK.rain };
const SINKS = { word: 'SINKS', hindi: 'डूबता है', color: INK.earth };

/**
 * The four things, in the order they go in. `tall` is how big each is made,
 * in metres; `under` is how much of a floating thing is below the water.
 * The sentences are the ones the lesson always had.
 */
const THINGS = [
  { id: 'apple', model: 'realapple', floats: true, tall: 0.42, under: 0.6, say: { en: 'The apple floats — it stays on top of the water.', hi: 'सेब तैरता है — पानी के ऊपर रहता है।' } },
  { id: 'egg', model: 'realegg', floats: false, tall: 0.32, lying: true, say: { en: 'The egg sinks — it goes to the bottom.', hi: 'अंडा डूब जाता है — नीचे बैठ जाता है।' } },
  { id: 'coconut', model: 'realcoconut', floats: true, tall: 0.52, under: 0.55, say: { en: 'The coconut floats — it stays on top of the water.', hi: 'नारियल तैरता है — पानी के ऊपर रहता है।' } },
  { id: 'spoon', model: 'realspoon', floats: false, long: 0.8, tilt: 32, say: { en: 'The spoon sinks — it goes to the bottom.', hi: 'चम्मच डूब जाता है — नीचे बैठ जाता है।' } },
];

const LAST = { en: 'The apple and the coconut float. The egg and the spoon sink.', hi: 'सेब और नारियल तैरते हैं। अंडा और चम्मच डूब जाते हैं।' };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, tub: 8500, thing: 8000, last: 9500 };

const BUDGET = {
  distinctProps: 10,
  why:
    'Ten models stand round the pond (mango tree, the far tree of the tree line, lotus, bulrush, boulder, rocks, duck, thatched hut, banana plant, daisies) where a place is allowed four: ' +
    'a pond with one tree beside it is a puddle in a lawn. All are light; the heaviest is the boulder at 4,500 triangles. ' +
    'The lesson adds five small ones: the wooden stand, and the apple, egg, coconut and spoon that go into the tub.',
};

/**
 * Where things are. The child sits at 0 0 0, eyes 1.25 m up, looking along
 * -z. The stand is 3.4 m ahead, which is as near as it can be and still show its foot over the caption bar; the top of the water is a little below the
 * child's eyes, so they look across it and into the tub from the side.
 */
const STAND = { x: 0, z: -3.4, tall: 0.24 }; // realwoodplatform is 0.3 m high; this makes it 2.3 m wide
const GLASS = { radius: 1, height: 0.95, level: 0.8, foot: 0.035 };
const WATER = { top: STAND.tall + GLASS.height * GLASS.level, bottom: STAND.tall + GLASS.foot };
/** How far over the water a thing is let go. */
const DROP = 1.45;
const PLAN = {
  word: { x: 0, y: 2.55, z: -4.8, most: 0.62, widest: 3.8 },
  hindi: { y: 1.85, height: 0.5 },
  /** The last step: where each thing ends up, floaters over the left half and sinkers on the right. */
  last: { apple: { x: -0.6 }, coconut: { x: -0.1 }, egg: { x: -0.12, z: 0.3 }, spoon: { x: 0.42, z: -0.1 } },
  /** The last step's two names, side by side. */
  pair: { x: 1.4, most: 0.42, widest: 2.2, card: 0.42 },
};

const font = await loadFont();
const tables = await loadTables();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const sign = signs(font, PLAN);

const stand = thing(library, 'stand', 'realwoodplatform', { x: STAND.x, z: STAND.z }, STAND.tall);
const tub = {
  id: 'tub', build: 'glasstub', contact: false,
  params: { radius: GLASS.radius, height: GLASS.height, level: GLASS.level },
  position: at(STAND.x, STAND.tall, STAND.z),
};

/**
 * One thing in the tub, at `where` (metres from the tub's middle).
 *
 * A floating thing is placed where it ends up, part of it under the water. A
 * sunk one is placed on the bottom, and told how much water is over it: it
 * falls to the top of the water and goes down slowly from there.
 */
function dropped(id, it, where = {}) {
  const entry = library[it.model];
  const tall = it.tall ?? (it.long * entry.height) / entry.width;
  const x = STAND.x + (where.x ?? 0);
  const z = STAND.z + (where.z ?? 0);
  if (it.floats) {
    return thing(library, id, it.model, { x, y: WATER.top - tall * it.under, z }, tall, 20, {
      contact: false, arrive: { how: 'float', from: DROP + tall * it.under, depth: 0.16 },
    });
  }
  // An egg on the bottom lies on its side: turned over about its foot, so moved along and up by half of itself.
  const wide = (tall * entry.width) / entry.height;
  const rest = it.lying
    ? { x: x + tall / 2, y: WATER.bottom + wide / 2, z }
    : { x, y: WATER.bottom + (it.tilt ? 0.05 : 0), z };
  return thing(library, id, it.model, rest, tall, 0, {
    contact: false, tilt: it.tilt ?? 0, lean: it.lying ? 90 : 0,
    arrive: { how: 'sink', from: DROP, depth: WATER.top - rest.y },
  });
}

/** The rings on the water where a thing went in. A floating thing keeps the water moving a little; over a sunk one it goes still. */
const rings = (id, floats, where = {}) => sky(id, 'ripple', { x: STAND.x + (where.x ?? 0), y: WATER.top + 0.006, z: STAND.z + (where.z ?? 0) }, {
  radius: GLASS.radius * 0.9, wait: 0.6, rest: floats ? 0.3 : 0.05,
});

const tubSign = sign('Tub', TUB.word, TUB.hindi, INK.leaf);
const floatSign = sign('Floats', FLOATS.word, FLOATS.hindi, FLOATS.color);
const sinkSign = sign('Sinks', SINKS.word, SINKS.hindi, SINKS.color);
const pair = (key, name, side) => sign(key, name.word, name.hindi, name.color, { x: side * PLAN.pair.x, most: PLAN.pair.most, widest: PLAN.pair.widest, card: PLAN.pair.card });
const floatLast = pair('FloatsLast', FLOATS, -1);
const sinkLast = pair('SinksLast', SINKS, 1);

const objects = [stand, tub, ...tubSign, ...floatSign, ...sinkSign, ...floatLast, ...sinkLast];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// The stand and the tub are in every step's list: they are what the lesson is about, not scenery.
const always = [stand.id, tub.id];

// "Hello kids! Today we will play with water.": the tub on its stand by the pond.
step(HELLO, LENGTH.hello, { show: always });

// "This is a tub of water. Let us see what floats and what sinks."
step(TUB.say, LENGTH.tub, { show: [...always, ...ids(tubSign)] });

// "The apple floats — it stays on top of the water.": one thing dropped in, and what it did.
for (const it of THINGS) {
  const one = dropped(it.id, it);
  const water = rings(`${it.id}Rings`, it.floats);
  objects.push(one, water);
  step(it.say, LENGTH.thing, { show: [...always, ...ids(it.floats ? floatSign : sinkSign), one.id, water.id] });
}

// "The apple and the coconut float. The egg and the spoon sink.": all four go in together.
// (These four throw no shadow: with all of them in the tub at once the lesson is at its heaviest.)
const all = THINGS.map((it) => ({ ...dropped(`${it.id}Last`, it, PLAN.last[it.id]), castShadow: false }));
const allRings = rings('lastRings', true);
objects.push(...all, allRings);
step(LAST, LENGTH.last, { show: [...always, ...ids(floatLast), ...ids(sinkLast), ...ids(all), allRings.id] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'pondside',
  notes:
    'Sink and float, with a clear tub of water on a low wooden stand by a pond. "Hello kids!" first, then "This is a tub of water". ' +
    'Then four real things are dropped in ONE at a time: the apple bobs back up and floats, the egg goes slowly to the bottom, the coconut floats, the spoon sinks; over the tub hangs FLOATS or SINKS in solid letters and in Hindi. ' +
    'Last, all four go in together and each finds its place: apple and coconut on top (left), egg and spoon on the bottom (right). ' +
    'The tub is drawn and clear so the child sees into the water from the side (glasstub and ripple, app/src/builders/tubwater.js); the falling is arrive: float / sink (app/src/behaviours/arrive.js). ' +
    'The things are real models made about five times their real size. Words and layout both come from tools/build/sinkfloat.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
