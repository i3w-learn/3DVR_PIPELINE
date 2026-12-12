#!/usr/bin/env node
/**
 * Build a village, and then a city, on the same plain.
 *
 *   node tools/build/villagecity.js     rewrites app/lessons/evs-ukg-village-city.json
 *
 * The place is a wide flat plain (app/stages/villagecity.json) and the lesson
 * builds on it twice. First a VILLAGE: an earth lane, low houses far apart
 * under mango trees, a hand pump, hay, hens and a goat; then an arrow at the nearest
 * house, which has ONE FLOOR and a veranda in front. Then the village goes
 * and a CITY stands on the same ground: a paved street with a bus, a car and
 * an auto on it, street lights, and tall buildings close together on both
 * sides; then an arrow at the block of flats, which has FIVE FLOORS. Last,
 * the low house and the tall block side by side, each under its name.
 *
 * Everything is a real model. The five city buildings came in for this
 * lesson (realflatsfour, realflatsfive, realflatsnine, realofficeblock,
 * realhighrise); they stand far back, because a building has to be far away
 * to be seen from foot to roof: the child looks up 40 degrees at most.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. The five sentences the lesson always
 * had are kept word for word, so their recorded clips still fit; only the
 * hello is new. A clip is named after its step, and the hello now comes
 * first, so every clip's number has moved up by one.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { INK, ids, signs, sky, thing } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-village-city';

const HELLO = { en: 'Hello kids! Today we will see a village and a city.', hi: 'नमस्ते बच्चो! आज हम गाँव और शहर देखेंगे।' };

/** The sentences are the ones the lesson always had. */
const VILLAGE = { word: 'VILLAGE', hindi: 'गाँव', say: { en: 'This is a village. The houses are low, and far apart.', hi: 'यह गाँव है। घर छोटे हैं और दूर-दूर हैं।' } };
const ONE = { word: 'ONE FLOOR', hindi: 'एक मंज़िल', say: { en: 'Just one floor, with a veranda in front.', hi: 'छत पर एक ही मंज़िल।' } };
const CITY = { word: 'CITY', hindi: 'शहर', say: { en: 'Now this is a city. The buildings are tall.', hi: 'अब यह शहर है। इमारतें ऊँची हैं।' } };
const FIVE = { word: 'FIVE FLOORS', hindi: 'पाँच मंज़िल', say: { en: 'Four floors, five floors — one on top of another.', hi: 'चार, पाँच मंज़िल — एक के ऊपर एक।' } };
const BOTH = { say: { en: 'Low in the village, tall in the city — and people live in both.', hi: 'गाँव में घर नीचे, शहर में ऊपर। दोनों में लोग रहते हैं।' } };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, place: 8500, floors: 8000, both: 9500 };

/**
 * The plain itself has three models. What the checker has to be told about is
 * the lesson: a village and a city are each made of many different things.
 */
const BUDGET = {
  distinctProps: 3,
  triangles: 236000,
  why:
    'The plain has three models (mango tree, the far tree of the tree line, daisies). The lesson brings the rest, and shows only ONE of its two sets at a time: ' +
    'a village (three kinds of low house, mango tree, hand pump, hay bale, hen, goat, banana plant, fence) and a city (five buildings, street light, bus, car, auto). ' +
    'The checker adds the two sets together, which is 235,000 triangles with the shadow pass, so the cap is raised to that. ' +
    'What is ever on screen is one set: 130,000 with the village up and 149,000 with the city, both under the usual 150,000. ' +
    'Four of the five buildings are under 4,000 triangles; the brick block of flats is 20,700 because its windows and balconies are modelled (it will not thin further), and it stands nearest. ' +
    'A village of one house, or a city of one building, would teach the opposite of the lesson: "far apart" and "close together" need several.',
};

/**
 * Where things are. The child sits at 0 0 0, eyes 1.25 m up, looking along
 * -z. Both the lane and the street run straight ahead from the child, with
 * the houses and the buildings on either side of it, so the names can hang
 * over the middle and hide neither row.
 */
const PLAN = {
  word: { x: 0, y: 2.6, z: -6.6, most: 0.62, widest: 3.9 },
  hindi: { y: 1.9, height: 0.5 },
  /**
   * The last step's two names stand over the two buildings themselves, and
   * are as much bigger as they are further away: how far over the roof the
   * card's foot is, the card's height, the gap to the letters and how tall and
   * wide those may be.
   */
  over: {
    low: { lift: 0.5, card: 0.85, gap: 0.3, most: 1.05, widest: 6.5 },
    tall: { lift: 0.4, card: 1, gap: 0.35, most: 1.15, widest: 9, forward: 6.5 },
  },
};

const font = await loadFont();
const tables = await loadTables();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const sign = signs(font, PLAN);

/** A real thing at its own height in the library times `grow`. */
const put = (id, model, x, z, yaw = 0, grow = 1, more = {}) =>
  thing(library, id, model, { x, z }, library[model].height * grow, yaw, more);

/** A strip of ground: a lane, a street, a pavement. It lies along -z unless turned. */
const strip = (id, x, y, z, params) => ({
  id, build: 'path', contact: false, castShadow: false, params,
  position: at(x, y, z),
});

/* ----------------------------------------------------------------- village */

// The nearest house, on the left: one floor, a tiled roof, a veranda in front.
const house = put('houseVeranda', 'realmudhouse', -8.6, -13.5, 14);
const village = [
  strip('lane', 0, 0, -24, { length: 44, width: 2.8, kerb: 0, surface: 'plaster', tint: '#c9a274', repeat: 30 }),
  house,
  put('houseThatch', 'realthatchhouse', 9.8, -15.5, -16),
  put('houseFar', 'realverandahouse', -7.5, -38, 20, 1, { castShadow: false }),
  put('houseThatchFar', 'realthatchhouse', 8.5, -44, -20, 1, { castShadow: false }),
  put('mango1', 'realmangotree', -20.5, -19, 40, 1.2, { contact: false }),
  put('mango2', 'realmangotree', 19, -21, 250, 1.15, { contact: false }),
  put('pump', 'realhandpump', 3.6, -8.6, -30),
  put('hay1', 'realhaybale', 6.4, -11.2, 30, 2),
  put('hay2', 'realhaybale', 7.6, -12.3, 80, 2),
  put('banana1', 'realbananaplant', -13.6, -9.6, 200, 1, { contact: false }),
  put('banana2', 'realbananaplant', 14.8, -17.5, 70, 1, { contact: false }),
  put('fence1', 'realfence', -4.2, -8.4, 90, 1.15, { contact: false }),
  put('fence2', 'realfence', -4.2, -11.74, 90, 1.15, { contact: false }),
  put('hen1', 'realhen', -2.4, -6.6, 60, 1.2, { clip: 'peck_idle2' }),
  put('hen2', 'realhen', -3.3, -7.7, 200, 1.1, { clip: 'peck_idle2' }),
  put('goat', 'realgoat', 4.8, -9.8, -60, 1.1, { clip: 'Armature|idle' }),
];

/* -------------------------------------------------------------------- city */

// The block of flats on the right: five floors, counted in the lesson.
const flats = put('flatsFive', 'realflatsfive', 19.5, -30, 180, 1, { contact: false });
const light = (id, x, z, yaw, more = {}) => put(id, 'realroadlight', x, z, yaw, 1, { contact: false, ...more });
const city = [
  // Paving right across, then the street and its two pavements on top of it.
  strip('cityGround', 0, 0, -36, { length: 66, width: 96, kerb: 0, surface: 'plaster', tint: '#b4b1aa', repeat: 40 }),
  strip('street', 0, 0.012, -35, { length: 64, width: 7, kerb: 0.12, surface: 'asphalt', repeat: 22, kerbColor: '#c9c4b8', lane: true }),
  put('flatsFour', 'realflatsfour', -13.6, -26, 0, 1, { contact: false }),
  flats,
  put('flatsNine', 'realflatsnine', -40, -43, 0, 1, { contact: false, castShadow: false }),
  put('flatsNineFar', 'realflatsnine', 37, -52, 90, 1, { contact: false, castShadow: false }),
  put('office', 'realofficeblock', -10, -58, 0, 1, { contact: false, castShadow: false }),
  put('tower', 'realhighrise', 12, -64, 0, 0.48, { contact: false, castShadow: false }),
  light('light1', -4.6, -9, 0),
  light('light2', 4.6, -15, 180),
  light('light3', -4.6, -23, 0, { castShadow: false }),
  // Traffic keeps to the left: the car and the auto go away from the child, the bus comes towards them.
  put('bus', 'realbus', 1.75, -19, 0),
  put('car', 'realcar', -1.8, -11, 180),
  put('auto', 'realauto', -1.75, -24, 180),
];

/* ------------------------------------------------------------------- names */

const villageSign = sign('Village', VILLAGE.word, VILLAGE.hindi, INK.earth);
const oneSign = sign('One', ONE.word, ONE.hindi, INK.leaf);
const citySign = sign('City', CITY.word, CITY.hindi, INK.city);
const fiveSign = sign('Five', FIVE.word, FIVE.hindi, INK.red);

const top = (it) => Number(it.position.split(' ')[1]) + library[it.model].height * Number(it.scale.split(' ')[0]);
const [hx, , hz] = house.position.split(' ').map(Number);
const [fx, , fz] = flats.position.split(' ').map(Number);

/** A name over a building's own roof (the last step): the card just over the roof, the letters over the card. */
function over(key, name, color, x, roof, z, how) {
  const foot = roof + how.lift;
  return signs(font, {
    word: { x, y: foot + how.card + how.gap, z, most: how.most, widest: how.widest },
    hindi: { y: foot, height: how.card },
  })(key, name.word, name.hindi, color);
}
const villageLast = over('VillageLast', VILLAGE, INK.earth, hx, top(house), hz, PLAN.over.low);
// The flats' name hangs over their front wall, not their middle: from the child's seat that is over the roof line.
const cityLast = over('CityLast', CITY, INK.city, fx, top(flats), fz + PLAN.over.tall.forward, PLAN.over.tall);

// The arrows: down on to the roof of the low house, and down on to the roof of the flats.
const lowArrow = sky('arrowLow', 'partarrow', { x: hx, y: top(house) + 0.35, z: hz }, { length: 2.4, from: 90, color: INK.leaf });
const tallArrow = sky('arrowTall', 'partarrow', { x: fx, y: top(flats) + 0.4, z: fz + 6.4 }, { length: 3.2, from: 90, color: INK.red });

const objects = [
  ...villageSign, ...oneSign, ...citySign, ...fiveSign, ...villageLast, ...cityLast,
  ...village, lowArrow, ...city, tallArrow,
];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids! Today we will see a village and a city.": the village, with no name yet.
step(HELLO, LENGTH.hello, { show: ids(village) });

// "This is a village. The houses are low, and far apart."
step(VILLAGE.say, LENGTH.place, { show: [...ids(villageSign), ...ids(village)] });

// "Just one floor, with a veranda in front.": an arrow on the nearest house.
step(ONE.say, LENGTH.floors, { show: [...ids(oneSign), ...ids(village), lowArrow.id] });

// "Now this is a city. The buildings are tall.": the village goes, and the city stands on the same ground.
step(CITY.say, LENGTH.place, { show: [...ids(citySign), ...ids(city)] });

// "Four floors, five floors — one on top of another.": an arrow on the block of flats.
step(FIVE.say, LENGTH.floors, { show: [...ids(fiveSign), ...ids(city), tallArrow.id] });

// "Low in the village, tall in the city — and people live in both.": the low house and the tall block, side by side.
step(BOTH.say, LENGTH.both, { show: [...ids(villageLast), ...ids(cityLast), house.id, flats.id] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'villagecity',
  notes:
    'A village and then a city, built on the same plain. "Hello kids!" first, over the village. ' +
    'VILLAGE: an earth lane, low houses far apart, a hand pump, hay, hens and a goat; then an arrow on the nearest house: ONE FLOOR, with a veranda in front. ' +
    'CITY: the village goes and a paved street stands there with a bus, a car and an auto, street lights and tall buildings close together; then an arrow on the block of flats: FIVE FLOORS. ' +
    'Last, the low house and the tall block side by side, each under its name. Names are in solid letters with Hindi on a card. ' +
    'The steps switch two whole sets (`village`, `city`) with `show`. Words and layout both come from tools/build/villagecity.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
