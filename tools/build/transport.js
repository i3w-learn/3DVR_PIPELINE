#!/usr/bin/env node
/**
 * Lay the "kinds of transport" lesson out on a plain page.
 *
 *   node tools/build/transport.js     rewrites app/lessons/eng-lkg-transport-types.json
 *                                     and its place, app/stages/transportpage.json
 *
 * The lesson was on a road beside a lake: a hut on stilts, a fence, a
 * lighthouse, hills and trees stood behind every vehicle, the car was nearly
 * black, the ship a rusty wreck, the helicopter's rotor stuck up as if
 * snapped, and three steps ("These go on the road.") showed a word and
 * nothing that went. Here there is one page of one pale sky colour, and
 * nothing on it but:
 *
 *   ONE ribbon across the bottom of the picture, which says where we are:
 *     a slice of ground with a road on it      (car, bus, bicycle, auto)
 *     the same slice with a railway on it      (the train: a train does not go on the road)
 *     a slice of water with waves along its top (boat, ship, sailboat)
 *     a bank of white clouds                    (aeroplane, helicopter, rocket)
 *   the thing itself, a big bright toy, which comes in along its ribbon,
 *     stops in front of the child and turns a little towards them
 *   its name, in solid letters with the Hindi on a card under it
 *
 * "Hello kids!" shows a short piece of each ribbon side by side, with a car,
 * a sailboat and an aeroplane on them, and names each as the voice comes to
 * it. "These go on the road." brings the whole ribbon and its things, small,
 * rolling in to stand in a row.
 *
 * The toys are models from the library painted and dressed by the `toyride`
 * builder (app/src/builders/transportworlds.js): a red car with pale windows
 * and children looking out, a ship with steam, a helicopter whose rotor
 * turns. One little girl with pigtails and red bows rides everything.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (eng-lkg-transport-types-s03.mp3). No sentence was changed, so no clip was
 * recorded again, and no step is shorter than it was.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-transport-types';
const STAGE = 'transportpage';

const HELLO = {
  en: 'Hello kids! How do we go from one place to another? By transport! Some go on the road, some on water, and some in the sky.',
  hi: 'नमस्ते बच्चो! हम एक जगह से दूसरी जगह कैसे जाते हैं? गाड़ियों से! कुछ सड़क पर चलती हैं, कुछ पानी पर, और कुछ आसमान में।',
};

/** The three places in the order the lesson takes them, what is said of each, and the things that go there. */
const GROUPS = [
  {
    where: 'road',
    say: { en: 'These go on the road.', hi: 'ये सड़क पर चलती हैं।' },
    things: [
      { key: 'car', say: { en: 'This is a car.', hi: 'यह कार है।' } },
      { key: 'bus', say: { en: 'This is a bus.', hi: 'यह बस है।' } },
      { key: 'bicycle', say: { en: 'This is a bicycle.', hi: 'यह साइकिल है।' } },
      // The voice names the train among the things of the road. It is never shown on one: for its step the road is a railway.
      { key: 'train', say: { en: 'This is a train.', hi: 'यह रेलगाड़ी है।' } },
      { key: 'auto', say: { en: 'This is an auto.', hi: 'यह ऑटो है।' } },
    ],
  },
  {
    where: 'water',
    say: { en: 'These go on the water.', hi: 'ये पानी पर चलती हैं।' },
    things: [
      { key: 'boat', say: { en: 'This is a boat.', hi: 'यह नाव है।' } },
      { key: 'ship', say: { en: 'This is a ship.', hi: 'यह जहाज़ है।' } },
      { key: 'sailboat', say: { en: 'This is a sailboat.', hi: 'यह पाल वाली नाव है।' } },
    ],
  },
  {
    where: 'sky',
    say: { en: 'These fly in the sky.', hi: 'ये आसमान में उड़ते हैं।' },
    things: [
      { key: 'aeroplane', say: { en: 'This is an aeroplane.', hi: 'यह हवाई जहाज़ है।' } },
      { key: 'helicopter', say: { en: 'This is a helicopter.', hi: 'यह हेलीकॉप्टर है।' } },
      { key: 'rocket', say: { en: 'This is a rocket.', hi: 'यह रॉकेट है।' } },
    ],
  },
];

/** How long a step stays up, in milliseconds (never shorter than it was: `stepsFor` keeps the longer). */
const LENGTH = { hello: 15500, place: 7000, thing: 7500 };

/** Where the child's eyes are (the stage's `start`). */
const EYE = { y: 1.25, z: 0.2 };

/** The page: one pale sky colour all round; and how strongly it is lit. */
const PAGE = '#d6ecfb';
const LIGHT = { sky: 0.6, sun: 1.7, fill: 0.4 };

/**
 * The ribbon across the bottom: a slab `height` tall whose front is cut and
 * seen, `depth` from front to back, with its middle `z` in front of the
 * child. The road, the rails and the water's top are all on it, so every
 * thing in the lesson stands at one distance and the picture is the same
 * shape in every step. It is deep enough for a long car to turn a little
 * towards the child and still have all four wheels on the road.
 */
const SLAB = { z: -3.1, depth: 2.6, height: 0.5, length: 18, road: 1.9, rail: 0.9 };
/** How high things stand on it: the builders' own sums (app/src/builders/transportworlds.js). */
const TOP = { road: SLAB.height + 0.088, rail: SLAB.height + 0.196, water: SLAB.height };

/** One colour of word for each place. */
const INK = { road: '#e8590c', water: '#0b7fa3', sky: '#6741d9' };
const PLACE = {
  road: { word: 'ROAD', hindi: 'सड़क' },
  water: { word: 'WATER', hindi: 'पानी' },
  sky: { word: 'SKY', hindi: 'आसमान' },
};

const CARD = '#fffdf3';
/**
 * A name: how tall its letters are, and the Hindi card under them. A name
 * stands at one of two heights: `over` its thing, or `beside` a tall one.
 * Nothing in the lesson is more than about 25 degrees above the child's eyes.
 */
const NAME = { letters: 0.34, card: 0.26, gap: 0.09, widest: 3.3, over: 2.1, beside: 1.3 };

/** The faces at the windows: the girl who rides everything, and her friends. */
const GIRL = { hair: 'pigtails', skin: '#d8a273' };
const BOY = { hair: 'short', skin: '#c98f5f' };
const CAP = { hair: 'cap', skin: '#e0ad80', cap: '#f08c00' };
const DRIVER = { hair: 'cap', skin: '#c98f5f', cap: '#2f6fd0' };
const GLASS = '#cdeefc';
/** The white water round a hull where it sits in the water: a flat patch a little bigger than the hull. */
const FOAM = '#f4fbff';
const RED = '#d11f1f', YELLOW = '#ffa800', BLUE = '#2563c9', DARK = '#2b2e34';

/** The windows of the bus, front to back, and who looks out of each. */
const BUS_WINDOWS = [2.75, 1.53, 0.31, -0.91, -2.13, -3.35];
const BUS_RIDERS = [DRIVER, GIRL, null, BOY, CAP, null];

/**
 * The things. `model` is painted by the names of its materials (`paint`),
 * `hide` takes parts of it away, and `extras` are put on it, all in the
 * model's own metres (where its side is, and its windows, was measured by
 * casting rays at it). `long` (or `tall`) is how big it is shown; `high` how
 * tall the model is without its smoke; `sink` how far down in the water its
 * foot is; `foot` how high a flier's lowest point is. `name` is where its
 * name goes: over it, or beside it (to its right, the thing then standing
 * left of the middle) for the tall ones.
 */
const THINGS = {
  car: {
    word: 'CAR', hindi: 'कार', model: 'car', long: 3.6, name: 'over',
    paint: `LightBlue=${RED};Windows=${GLASS};Black=${DARK};Grey=#9aa1ab;Material.007=#eef1f4;Headlights=#fff4b8;TailLights=#ff7466`,
    extras: [
      { kind: 'face', at: [-0.86, 1.17, 0.3], r: 0.19, ...BOY },
      { kind: 'face', at: [-0.86, 1.17, -0.85], r: 0.19, ...GIRL },
    ],
  },
  bus: {
    // The model is drawn back to front (its nose at -z): `turn` puts that right, and shows the child the side with the door.
    word: 'BUS', hindi: 'बस', model: 'bus', long: 3.4, length: 9, name: 'beside', turn: 180,
    paint: `02___Default=${YELLOW};_crayfishdiffuse=#ffffff;03___Default=${DARK}`,
    hide: 'Text100',
    extras: [
      ...BUS_WINDOWS.map((z) => ({ kind: 'box', at: [-1.93, 3.05, z], size: [0.05, 0.9, 1.05], color: GLASS, shade: [1, 1] })),
      // Two panes in the door, and the windscreen, which leans back.
      ...[1.17, 1.52].map((z) => ({ kind: 'box', at: [-1.92, 1.75, z], size: [0.05, 0.95, 0.27], color: GLASS, shade: [1, 1] })),
      { kind: 'box', at: [0, 3.22, 3.8], size: [3.4, 1.02, 0.06], tilt: -17, color: GLASS, shade: [1, 1] },
      ...BUS_WINDOWS.flatMap((z, i) => (BUS_RIDERS[i] ? [{ kind: 'face', at: [-1.9, 2.98, z], r: 0.34, ...BUS_RIDERS[i] }] : [])),
    ],
  },
  bicycle: { word: 'BICYCLE', hindi: 'साइकिल', model: 'bicycle', long: 2.5, name: 'beside', extras: [] },
  train: {
    word: 'TRAIN', hindi: 'रेलगाड़ी', model: 'train', long: 2.5, high: 3.3, name: 'over', on: 'rail',
    paint: `13___Default=${RED};21___Default=${YELLOW};02___Default=${BLUE};07___Default=${GLASS};19___Default=${DARK}`,
    // Its own bit of track, and its smoke that never moved: the lesson has rails, and steam that puffs.
    hide: '03___Default;20___Default;15___Default',
    // Without its own bit of track the engine's wheels are 0.17 of its metres off the ground.
    lift: -0.17,
    extras: [
      { kind: 'steam', at: [0, 3.3, 2.7], r: 0.4, rise: 2, back: 2.4, every: 2.6 },
      { kind: 'face', at: [-0.7, 2.47, 0.1], r: 0.27, ...DRIVER },
    ],
    coaches: [
      { long: 1.9, body: '#f59f00', roof: BLUE, riders: 'pigtails,short,cap,short' },
      { long: 1.9, body: '#2f9e44', roof: RED, riders: 'short,none,cap,short' },
    ],
  },
  auto: { word: 'AUTO', hindi: 'ऑटो', build: 'toyauto', long: 2.3, tall: 0.72, name: 'beside' },

  boat: {
    word: 'BOAT', hindi: 'नाव', model: 'boat', long: 3.2, high: 1.62, name: 'over', sink: 0.28,
    paint: 'DarkWood=#a4561f;Wood=#e39a4a',
    // The girl, rowing: an oar on a pin at each side. Under the hull, the white water it makes.
    extras: [
      { kind: 'bust', at: [0, 1.3, -0.25], r: 0.3, top: RED, ...GIRL },
      { kind: 'oar', at: [-0.98, 0.78, -0.1], long: 1.15 },
      { kind: 'oar', at: [0.98, 0.78, -0.1], long: 1.15, far: true },
      { kind: 'ball', at: [0, 0.29, -0.05], size: [1.32, 0.012, 2.15], color: FOAM, shade: [1, 1] },
    ],
  },
  ship: {
    word: 'SHIP', hindi: 'जहाज़', model: 'ship', long: 4.4, high: 6.2, name: 'over', sink: 0.5,
    // White above, red below the line and on its funnels; blue portholes, cabin windows and a band along the hull.
    paint: `Black=${RED};Red=${RED};F2F2F2=#ffffff;Texture=#ffffff`,
    extras: [
      ...[-7.8, -6.3, -4.8, -3.3, -1.8, -0.3, 1.2, 2.7, 4.2].map((z) => ({ kind: 'ball', at: [-2.2, 2.2, z], size: [0.05, 0.21, 0.21], color: BLUE, shade: [1, 1] })),
      ...[-7, -5.2, -3.4, -1.6, 0.2, 2, 3.8].map((z) => ({ kind: 'box', at: [-1.77, 3.66, z], size: [0.05, 0.3, 0.62], color: BLUE, shade: [1, 1] })),
      { kind: 'box', at: [-2.21, 2.88, -1.6], size: [0.05, 0.13, 13.4], color: BLUE, shade: [1, 1] },
      { kind: 'steam', at: [0, 6.1, -3.6], r: 0.5, rise: 1.9, back: 2.6, every: 3.4 },
      { kind: 'ball', at: [0, 0.53, -1.1], size: [2.8, 0.02, 8.7], color: FOAM, shade: [1, 1] },
    ],
  },
  sailboat: {
    word: 'SAILBOAT', hindi: 'पाल वाली नाव', model: 'sailboat', tall: 2.3, name: 'beside', sink: 0.22,
    paint: '07___Default=#d9480f',
    extras: [{ kind: 'bust', at: [0, 1.74, -1.5], r: 0.34, top: RED, ...GIRL }, { kind: 'ball', at: [0, 0.235, 0], size: [1.52, 0.012, 2.55], color: FOAM, shade: [1, 1] }],
  },

  // Its name stands over its body, clear of the tail fin at its left.
  aeroplane: { word: 'AEROPLANE', hindi: 'हवाई जहाज़', model: 'airplane', long: 5.4, high: 2.7, name: 'over', nameX: 0.75, nameY: 2.26, foot: 1, far: 0.9, extras: [] },
  helicopter: {
    // It flies low, so that the child looks at its rotor nearly edge on and its name stands clear above. With the rotor
    // it is longer than its body (`span`), and the middle of the whole is ahead of the body's middle (`mid`, its own metres).
    word: 'HELICOPTER', hindi: 'हेलीकॉप्टर', model: 'helicopter', long: 3.2, length: 6.46, span: 1.21, mid: 0.68, high: 2.36, name: 'over', nameY: 2.44, foot: 0.8, far: 0.9,
    paint: `_crayfishdiffuse=${YELLOW};07___Default=${YELLOW};03___Default=${RED};02___Default=${GLASS}`,
    // Its own rotors are one piece that cannot turn: the lesson's turn.
    hide: 'Box04_Box014',
    extras: [
      { kind: 'rotor', at: [0, 2.3, 1.39], r: 3.2 },
      { kind: 'rotor', at: [-0.36, 2.04, -2.78], r: 0.5, side: true, speed: 3.1 },
      { kind: 'face', at: [-0.78, 0.98, 2.55], r: 0.27, ...DRIVER },
      { kind: 'face', at: [-0.8, 0.98, 1.47], r: 0.27, ...GIRL },
    ],
  },
  rocket: {
    // Its own flame is short: a longer tongue of fire hangs under that, and the rocket stands high enough over the clouds to show it.
    word: 'ROCKET', hindi: 'रॉकेट', model: 'realrocket', tall: 1.85, name: 'beside', foot: 0.86, upright: true,
    extras: [{ kind: 'flame', node: 'fire' }, { kind: 'jet', at: [0, 0.1, 0], long: 0.25, r: 0.08 }],
  },
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

const r3 = (n) => Math.round(n * 1000) / 1000;
const cap = (key) => key[0].toUpperCase() + key.slice(1);
const ids = (list) => list.map((o) => o.id);

/** How wide a word is for each metre its letters are tall. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
/** The tallest the letters of `word` may be to fit in `widest` metres. */
const fit = (word, most, widest) => Math.min(most, Math.floor((widest / wide(word)) * 100) / 100);

/** A part to play that only waits, then pops up: for a name that comes when its thing has come. */
const popAt = (spot, t) => ({
  exact: true,
  path: [
    { t: 0, at: spot, size: 0.001 },
    { t: Math.max(0.05, t), at: spot, size: 0.001 },
    { t: t + 0.22, at: spot, size: 1.1 },
    { t: t + 0.4, at: spot, size: 1, stop: true },
  ],
});

/** A word in solid letters centred on `x`, its feet at `y`. Shallow letters that stand still. */
function letters(id, word, color, height, x, y, z, comes) {
  return {
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char: word, height, depth: r3(height * 0.14), drop: 0, color, float: false, shadow: false, spacing: SPACING },
    position: at(x, y, z),
    ...(comes === undefined ? {} : { perform: popAt([r3(x), r3(y), r3(z)], comes) }),
  };
}

/** The Hindi of a word on a pale card, centred on `x` with its foot at `y`. */
function card(id, hindi, height, x, y, z, comes) {
  return {
    id, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height, card: CARD },
    position: at(x, y, z),
    ...(comes === undefined ? {} : { perform: popAt([r3(x), r3(y), r3(z)], comes) }),
  };
}

/**
 * A name: the English word over its Hindi card, the pair centred on `x` with
 * the card's foot at `y`. `size` is how tall the letters are; `comes` the
 * second it pops up.
 */
function named(id, { word, hindi }, color, x, y, z, { size = NAME.letters, widest = NAME.widest, comes } = {}) {
  const k = size / NAME.letters;
  const height = fit(word, size, widest);
  const cardTall = NAME.card * k;
  return [
    letters(`word${id}`, word, color, height, x, y + cardTall + NAME.gap * k, z, comes),
    card(`hindi${id}`, hindi, cardTall, x, y, z, comes === undefined ? undefined : comes + 0.25),
  ];
}
/** How tall a name is altogether, for letters `size` tall. */
const nameTall = (size = NAME.letters) => (NAME.card + NAME.gap) * (size / NAME.letters) + size;

/** How big a thing is shown: its scale, and its length and height in the land's metres. */
function sized(what, long = what.long, tall = what.tall) {
  if (what.build) return { grown: 1, long, tall: long * what.tall };
  const size = library[what.model];
  if (!size) throw new Error(`${what.model} is not in the library`);
  const own = what.length ?? Math.max(size.depth, what.upright ? 0 : size.width);
  const grown = r3(what.tall && !what.long ? tall / size.height : long / own);
  return { grown, long: (what.upright ? size.width : own) * grown * (what.span ?? 1), tall: (what.high ?? size.height) * grown };
}

/** The object for one thing, `long` metres long, with its foot at `x`, `y`, `z` and turned by `yaw`. */
function toy(id, key, { x, y, z, yaw = 90, long, tall }) {
  const what = THINGS[key];
  const { grown } = sized(what, long ?? what.long, tall ?? what.tall);
  const base = { id, position: at(x, y + (what.lift ?? 0) * grown, z), rotation: `0 ${yaw} 0`, contact: false };
  if (what.build) return { ...base, build: what.build, params: { length: r3(long ?? what.long) } };
  return {
    ...base,
    build: 'toyride',
    params: { model: what.model, paint: what.paint ?? '', hide: what.hide ?? '', extras: JSON.stringify(what.extras ?? []), ...(what.turn ? { turn: what.turn } : {}) },
    scale: at(grown, grown, grown),
  };
}
/** The same, for a thing given by its length, or by its height if that is how it is measured. */
const small = (id, key, size, where) => toy(id, key, { ...where, ...(THINGS[key].long ? { long: size } : { tall: size }) });
const smallSize = (key, size) => (THINGS[key].long ? sized(THINGS[key], size) : sized(THINGS[key], undefined, size));

/** How high a thing's foot is in its place. */
function footOf(key, where, grown) {
  const what = THINGS[key];
  if (where === 'sky') return what.foot;
  if (where === 'water') return TOP.water - (what.sink ?? 0) * grown;
  return what.on === 'rail' ? TOP.rail : TOP.road;
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const placed = [];
const put = (list) => { placed.push(...list); return list; };

/* ------------------------------------------------------------ the ribbons */

const ribbon = (id, build, params, x = 0, z = SLAB.z) => ({ id, build, contact: false, castShadow: false, params, position: at(x, 0, z) });
const whole = { length: SLAB.length, depth: SLAB.depth, height: SLAB.height };
const WORLD = {
  road: put([ribbon('land', 'landslab', { ...whole, top: 'road', wide: SLAB.road })]),
  rail: put([ribbon('rails', 'landslab', { ...whole, top: 'rail', wide: SLAB.rail })]),
  water: put([ribbon('water', 'waterslab', { ...whole, fish: 5 })]),
  sky: put([
    ribbon('clouds', 'cloudbank', { ...whole, height: SLAB.height + 0.12 }),
    { id: 'cloudLeft', build: 'cloudpuff', contact: false, castShadow: false, params: { size: 2.4, drift: 0.3, every: 22, seed: 4 }, position: at(-6.3, 2.5, -7) },
    { id: 'cloudRight', build: 'cloudpuff', contact: false, castShadow: false, params: { size: 1.9, drift: 0.25, every: 17, seed: 9 }, position: at(6.6, 3, -7) },
  ]),
};

/* ----------------------------------------------------------- one thing */

/**
 * One thing in its own step: it comes in along its ribbon from the left,
 * stops in front of the child and turns a little towards them, and then its
 * name pops up. Gives the objects to show.
 */
function shown(key, where) {
  const what = THINGS[key];
  const { grown, long, tall } = sized(what);
  const beside = what.name === 'beside';
  const z = SLAB.z - (what.far ?? 0);
  const y = footOf(key, where, grown);
  const far = EYE.z - z;

  // Where it ends up. A thing with its name beside it stands left of the middle, the pair centred on the child.
  const word = fit(what.word, NAME.letters, beside ? 2.1 : NAME.widest);
  const wordWide = Math.max(wide(what.word) * word, 0.9);
  const gap = 0.36;
  const x = beside ? r3(-(wordWide + gap) / 2) : 0;
  const nameX = beside ? r3(x + long / 2 + gap + wordWide / 2) : what.nameX ?? 0;
  const nameY = what.nameY ?? (beside ? NAME.beside : NAME.over);

  const list = [];
  const arrives = what.upright ? 2.4 : what.coaches ? 2.8 : 2.2;
  const end = LENGTH.thing / 1000;
  const lift = (what.lift ?? 0) * grown;
  const spot = (t, px, py, more = {}) => ({ t, at: [r3(px), r3(py + lift), r3(z)], ...more });
  // On the ground it turns a little towards the child: no more than leaves every wheel on the road.
  const turned = what.coaches ? 90 : where === 'sky' ? 76 : 80;
  // Where it starts: with its nose well inside the picture, so that the first moment of the step already shows it.
  const start = Math.min(x - 2.2, -2.6 - long / 2);

  let way;
  if (what.upright) {
    // A rocket flies in leaning the way it goes, stands up straight, and then climbs slowly on its fire.
    way = [spot(0, start, y + 0.35, { yaw: 0, roll: -50 }), spot(arrives, x, y, { yaw: 0, roll: 0, stop: true }), spot(end, x, y + 0.08, { yaw: 0, roll: 0, stop: true })];
  } else if (where === 'sky') {
    // A flier comes down a little as it comes in, and hangs there.
    way = [spot(0, start, y + 0.5, { yaw: 90 }), spot(arrives, x, y, { yaw: 90, stop: true }), spot(arrives + 0.8, x, y, { yaw: turned, stop: true })];
  } else {
    way = [spot(0, start, y, { yaw: 90 }), spot(arrives, x, y, { yaw: 90, stop: true }), spot(arrives + 0.7, x, y, { yaw: turned, stop: true })];
  }
  const rocks = where === 'water' ? { bob: { high: 0.022, every: 2.8 } } : where === 'sky' && !what.upright ? { bob: { high: 0.05, every: 3.4 } } : {};
  // A thing whose middle is ahead of its body's middle stands that much back.
  const off = (what.mid ?? 0) * grown;
  for (const p of way) p.at[0] = r3(p.at[0] - off);
  list.push({ ...toy(key, key, { x: x - off, y, z }), perform: { exact: true, path: way, ...rocks } });

  // The coaches of a train follow their engine, each its own length behind.
  let behind = long / 2;
  (what.coaches ?? []).forEach((coach, i) => {
    const back = behind + 0.08 + coach.long / 2;
    behind = back + coach.long / 2;
    list.push({
      id: `${key}Coach${i + 1}`, build: 'toycoach', contact: false,
      params: { length: coach.long, body: coach.body, roof: coach.roof, riders: coach.riders },
      position: at(x - back, y, z), rotation: '0 90 0',
      perform: { exact: true, path: way.slice(0, 2).map((p) => ({ ...p, at: [r3(p.at[0] - back), r3(p.at[1] - lift), p.at[2]] })) },
    });
  });
  // A train is centred as a whole: engine and coaches together.
  if (what.coaches) {
    const shift = (behind - long / 2) / 2;
    for (const o of list) {
      for (const p of o.perform.path) p.at[0] = r3(p.at[0] + shift);
      const [px, py, pz] = o.position.split(' ').map(Number);
      o.position = at(px + shift, py, pz);
    }
  }

  list.push(...named(cap(key), what, INK[where], nameX, nameY, z, { size: word, widest: beside ? 2.1 : NAME.widest, comes: arrives + 0.15 }));
  // How big it is in the teacher's picture, and how high the top of its name is over the child's eyes: kept an eye on when sizes are changed.
  const reach = beside ? Math.abs(x) + long / 2 : Math.max(long + (behind - long / 2), wordWide) / 2;
  console.log(`  ${key.padEnd(10)} ${Math.round((437 * (long + behind - long / 2)) / far)} px long, ${Math.round((437 * tall) / far)} px tall; top ${r3(y + tall)} m; name top ${Math.round((Math.atan2(nameY + nameTall(word) - EYE.y, far) * 180) / Math.PI)}° up, ${Math.round((Math.atan2(Math.max(reach, nameX + wordWide / 2), far) * 180) / Math.PI)}° aside`);
  return list;
}

/* -------------------------------------------------- "These go on the …" */

/** How big each thing is in the row of its place, left to right: lengths in metres (a height for the two tall ones), and for a flier how high. */
const ROW = {
  road: { car: 1.3, bus: 1.85, bicycle: 0.8, auto: 0.82 },
  water: { boat: 1.35, ship: 2.2, sailboat: 1.2 },
  sky: { aeroplane: 1.9, helicopter: 1.45, rocket: 1 },
};
const FLIES = { aeroplane: 1.05, helicopter: 1, rocket: 0.92 };
/** The place's own word: bigger than a thing's name, and at one height in all three places. */
const TITLE = { size: 0.46, y: 1.84 };

/**
 * The place itself and what goes there: the ribbon, its word big over the
 * middle, and its things, small, coming in one after another to stand in a
 * row. The row begins a little to the left of where it ends, so that the
 * first moment of the step already has things in it. Gives the objects to show.
 */
function row(where) {
  const sizes = ROW[where];
  const gap = 0.3;
  const each = Object.keys(sizes).map((key) => ({ key, what: THINGS[key], ...smallSize(key, sizes[key]) }));
  const across = each.reduce((sum, one) => sum + one.long, 0) + gap * (each.length - 1);
  const list = [];
  let left = -across / 2;
  each.forEach((one, i) => {
    const x = left + one.long / 2 - (one.what.mid ?? 0) * one.grown;
    left += one.long + gap;
    const y = where === 'sky' ? FLIES[one.key] : footOf(one.key, where, one.grown);
    const lift = (one.what.lift ?? 0) * one.grown;
    // The one at the right-hand end goes first.
    const sets = 0.15 + (each.length - 1 - i) * 0.55, takes = 1.9;
    const yaw = one.what.upright ? 0 : 90;
    const from = [x - 2.5, y + (where === 'sky' ? 0.3 : 0)];
    // A rocket leans the way it goes until it is there.
    const lean = one.what.upright ? -50 : 0;
    const spot = (t, px, py, more = {}) => ({ t: r3(t), at: [r3(px), r3(py + lift), SLAB.z], yaw, ...more });
    const way = [spot(0, from[0], from[1], { roll: lean }), spot(sets, from[0], from[1], { roll: lean, stop: true }), spot(sets + takes, x, y, { roll: 0, stop: true })];
    const rocks = where === 'water' ? { bob: { high: 0.014, every: 2.6 + i * 0.3 } } : where === 'sky' && !one.what.upright ? { bob: { high: 0.03, every: 3 + i * 0.4 } } : {};
    list.push({ ...small(`row${cap(one.key)}`, one.key, sizes[one.key], { x, y, z: SLAB.z, yaw }), perform: { exact: true, path: way, ...rocks } });
  });
  list.push(...named(`Place${cap(where)}`, PLACE[where], INK[where], 0, TITLE.y, SLAB.z, { size: TITLE.size }));
  const far = EYE.z - SLAB.z;
  console.log(`  ${where} row: ${Math.round((437 * across) / far)} px wide, ${Math.round((Math.atan2(across / 2, far) * 180) / Math.PI)}° aside; word top ${Math.round((Math.atan2(TITLE.y + nameTall(TITLE.size) - EYE.y, far) * 180) / Math.PI)}° up`);
  return list;
}

/* ------------------------------------------------------- "Hello kids!" */

/**
 * The three places side by side: a short piece of each ribbon with one thing
 * on it, there from the first moment. As the voice comes to each ("some go on
 * the road, some on water, and some in the sky") its name pops up over it
 * and its thing gives a little jump.
 */
function hello() {
  const z = -3.4, pitch = 1.95, high = 0.9, piece = { length: 1.7, depth: 1.3, height: high };
  const said = { road: 6, water: 8.5, sky: 10.8 };
  const jump = (spot, yaw, t, more = {}) => ({
    exact: true,
    path: [
      { t: 0, at: spot, yaw, size: 1 },
      { t, at: spot, yaw, size: 1, stop: true },
      { t: t + 0.25, at: spot, yaw, size: 1.16, stop: true },
      { t: t + 0.6, at: spot, yaw, size: 1, stop: true },
    ],
    ...more,
  });
  const list = [];
  const one = (where, i, key, size, pieceOf, rocks) => {
    const x = (i - 1) * pitch;
    const { grown } = smallSize(key, size);
    const y = (where === 'sky' ? 1.02 : footOf(key, where, grown)) + high - SLAB.height;
    const yaw = where === 'road' ? 80 : where === 'sky' ? 78 : 90;
    list.push(pieceOf(x));
    // (Over its cloud the aeroplane would throw its shadow on a floor that is not drawn.)
    list.push({ ...small(`hello${cap(key)}`, key, size, { x, y, z, yaw }), ...(where === 'sky' ? { castShadow: false } : {}), perform: jump([r3(x), r3(y), z], yaw, said[where], rocks) });
    list.push(...named(`Hello${cap(where)}`, PLACE[where], INK[where], x, 2.24, z, { size: 0.3, widest: 1.5, comes: said[where] }));
  };
  one('road', 0, 'car', 1.3, (x) => ribbon('helloLand', 'landslab', { ...piece, top: 'road', wide: 0.84, seed: 5 }, x, z));
  one('water', 1, 'sailboat', 1.15, (x) => ribbon('helloWater', 'waterslab', { ...piece, fish: 2 }, x, z), { bob: { high: 0.014, every: 2.8 } });
  one('sky', 2, 'aeroplane', 1.6, (x) => ribbon('helloClouds', 'cloudbank', { ...piece, height: high + 0.12, seed: 5 }, x, z), { bob: { high: 0.03, every: 3.2 } });
  return list;
}

/* ------------------------------------------------------------- the lesson */

step(HELLO, LENGTH.hello, { show: ids(put(hello())) });

for (const group of GROUPS) {
  const world = WORLD[group.where];
  // "These go on the road.": the ribbon, its word, and its things in a row.
  const things = put(row(group.where));
  step(group.say, LENGTH.place, { show: ids([...world, ...things]) });

  for (const { key, say } of group.things) {
    // "This is a car.": the one thing, come to its place, and its name with it.
    const list = put(shown(key, group.where));
    const under = THINGS[key].on === 'rail' ? WORLD.rail : world;
    step(say, LENGTH.thing, { show: ids([...under, ...list]) });
  }
}

/** The page: one pale sky colour all round, lit from the child's left, with nothing on it. */
async function writeStage() {
  const stage = {
    id: STAGE,
    _comment:
      'The page the "kinds of transport" lesson is taught on (tools/build/transport.js): one pale sky colour all round, overhead and underfoot, and nothing in it. ' +
      'The lesson lays one ribbon across the bottom of the picture (a slice of ground with a road or a railway, a slice of water, a bank of clouds), and the things that go come in along that. ' +
      'It was a road beside a lake (lakejetty.json), where a hut, a fence, a lighthouse and hills stood behind every vehicle. Written by tools/build/transport.js: change it there; do not edit this file.',
    sky: { hdri: 'cloudy.jpg', intensity: LIGHT.sky },
    sun: {
      position: '-5 9 8',
      color: '#fff6e6',
      intensity: LIGHT.sun,
      _comment: 'To the left of the child and behind them: the near side of every toy is in the light, and its shadow falls back and to the right along its ribbon. Not as strong as on other pages: bright paint goes pale under a strong sun.',
    },
    light: { sky: '#f7fbff', ground: '#e9f1f7', intensity: LIGHT.fill },
    shadows: true,
    shadow: {
      extent: 12,
      mapSize: 3072,
      centre: '0 0 -3.2',
      contact: 0.3,
      _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.',
    },
    start: { position: at(0, EYE.y, EYE.z), facing: 0 },
    props: [
      { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3f6485', strength: 0.3 } },
    ],
  };
  const out = stageFile(STAGE);
  await fs.writeFile(out, `${JSON.stringify(stage, null, 2)}\n`);
  return out;
}

const seen = new Set();
const objects = placed.filter((o) => (seen.has(o.id) ? false : seen.add(o.id)));
const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  next: 'eng-lkg-transport-sort',
  notes:
    'The kinds of transport, on a plain page of one pale sky colour. One ribbon lies across the bottom of the picture and says where we are: a slice of ground with a road, the same with a railway for the train (a train is never shown on the road), a slice of water with waves, a bank of clouds. ' +
    '"Hello kids!" shows a short piece of each side by side, each named as the voice comes to it. "These go on the road." brings the whole ribbon with its things rolling in to stand in a row; then one thing at a time comes in along it, stops in front of the child and turns a little towards them, and its name pops up in solid letters with the Hindi under it. ' +
    'The toys are library models painted and dressed by the `toyride` builder (app/src/builders/transportworlds.js): children at the windows, a rotor that turns, steam, oars. Because a builder fetches them the checker does not count their triangles: measured in the browser, the busiest step draws about 48,000 a frame (shadows included) in 55 calls. ' +
    'It runs on into the touch game (eng-lkg-transport-sort), which is still by the lake road. Laid out by tools/build/transport.js, which also writes the page (app/stages/transportpage.json): change words and places there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
const stage = await writeStage();
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
console.log(`${path.relative(ROOT, stage)}: written`);
