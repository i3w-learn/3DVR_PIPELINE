#!/usr/bin/env node
/**
 * Lay out "Types of houses" (UKG EVS).
 *
 *   node tools/build/housetypes.js     writes app/stages/gharyatra.json and
 *                                      app/lessons/evs-ukg-types-of-houses.json
 *
 * Eight houses, each standing where it really stands. "Hello kids!" in a
 * village, then one house a step, and between houses the view goes dark and
 * the child is somewhere else (the `stand` jump of the birds and the
 * desert-and-snow lessons): the places lie 600 m apart along +x, far enough
 * that the haze hides each from the next.
 *
 *   HUT          a village of earth: the thatched hut, a mud house, hay, hens
 *   PUCCA HOUSE  a town lane: a plastered brick house, the shop-houses round it
 *   FLATS        a city street: a block of flats with tall buildings behind
 *   HOUSEBOAT    a lake under mountains: the houseboat rocks on the water,
 *                a small boat rows past, ducks swim
 *   IGLOO        snow to the mountains, snow falling
 *   TENT         a desert camp: tents, a fire burning, a camel
 *   STILT HOUSE  a house on poles over the water, bamboo round it
 *   TREE HOUSE   a forest, the house up in a big tree
 *
 * Only the village is the land itself (app/stages/gharyatra.json); every
 * other place — its ground, its far hills, everything on it — is a lesson
 * thing shown only on its own step, so one step only ever draws one place.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (evs-ukg-types-of-houses-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, STAGES_DIR, lessonFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-ukg-types-of-houses';
const STAGE = 'gharyatra';

/** How far apart the places are, in metres along +x. */
const S = 600;

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/** Where a name hangs as a rule: close in front of the child and high, so the house further off is seen whole under it. */
const PLAN = { word: { x: 0, y: 3.85, z: -7, most: 0.62, widest: 5.2 }, hindi: { y: 3.2, height: 0.5 } };

const COLOURS = {
  houses: '#b4531c', hut: '#8a5a12', pucca: '#c2410c', flats: '#7a3fb0', boat: '#0f6e8c',
  igloo: '#1d4ed8', tent: '#b91c1c', stilt: '#0f766e', tree: '#c2410c',
};

/* ----------------------------------------------------------- helpers -- */

/** A model `tall` metres high (or `long` metres along its longest side) at a place. */
function put(id, model, [x, y, z], { tall, long, yaw = 0, ...more } = {}) {
  const size = library[model];
  if (!size) throw new Error(`${model} is not in the library`);
  const k = long ? long / Math.max(size.width, size.depth, size.height) : (tall ?? size.height) / size.height;
  return { id, model, position: at(x, y, z), rotation: `0 ${yaw} 0`, scale: `${n3(k)} ${n3(k)} ${n3(k)}`, ...more };
}

/** A built thing (no model) at a place. */
const build = (id, kind, [x, y, z], params = {}, more = {}) => ({ id, build: kind, position: at(x, y, z), contact: false, castShadow: false, params, ...more });

/** Things far off: no shadow, no dark patch under them. */
const far = { contact: false, castShadow: false };

/** A point at place `i`, measured from where the child stands there. */
const P = (i) => (x, y, z) => [i * S + x, y, z];

/** The ring of far hills that hides the edge of the world at a place. */
const hills = (id, p, params) => build(id, 'dunes', p(0, 0, 0), { radius: 150, repeat: 46, segments: 110, matte: true, ...params });

/* ----------------------------------------------------- 0: the village -- */

const v = P(0);
const prop = (model, x, z, turn = 0, size = 1, more = {}) => ({ model, position: at(x, 0, z), rotation: `0 ${turn} 0`, scale: `${size} ${size} ${size}`, ...more });

const STAGE_FILE = {
  id: STAGE,
  _comment:
    'The village of the types-of-houses lesson (evs-ukg-types-of-houses): packed earth to low earthen rises all round, the thatched hut ahead, ' +
    'a mud house and a tiled house to the sides, hay, a hand pump and a rope cot. The other seven places of the lesson are NOT here: they are lesson things, ' +
    '600 m apart along +x, each shown only on its own step. WRITTEN BY tools/build/housetypes.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.42, turn: -116 },
  ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 40 },
  sun: { position: '-12 9 6', color: '#fff1dc', intensity: 2.3, _comment: 'Low on the child\'s left and a little behind, so every house throws a long shadow to the right.' },
  light: { sky: '#dde7ee', ground: '#8a7458', intensity: 0.2 },
  fog: { color: '#dfe5ea', near: 60, far: 220 },
  shadows: true,
  shadow: { extent: 30, mapSize: 3072, centre: '0 0 -12', contactLift: 0.03, _comment: 'Wide enough for a block of flats 30 m off; it follows the child from place to place.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    { build: 'dunes', position: '0 0 0', castShadow: false, contact: false, params: { radius: 150, inner: 24, height: 5, texture: 'drymud', repeat: 120, tint: '#f1f4fb', segments: 110, seed: 11, matte: true } },
    prop('realmudhouse', -12.5, -17, 25, 1),
    prop('realoldhouse', 13.5, -19, -30, 0.9),
    prop('realmudwall', -6.2, -9.5, 90, 1),
    prop('realmudwall', 6.6, -9.8, 90, 1),
    prop('realhaybale', 5.2, -7.6, 30, 2.2),
    prop('realhaybale', 6.3, -8.7, 80, 2.0),
    prop('realhandpump', -3.9, -6.4, -20, 1),
    prop('realcharpai', 3.6, -5.2, 70, 1.2),
    prop('realbananaplant', -9.5, -7.5, 200, 1, { contact: false }),
    prop('realbananaplant', 10.5, -12, 70, 1.1, { contact: false }),
    prop('realneem', -18, -4, 40, 0.8),
    prop('realneem', 19, -6, 200, 0.85),
    prop('realneem', -11, 9, 120, 0.8, { castShadow: false }),
    prop('realthatchhouse', 9, 10, 160, 1, { castShadow: false }),
    prop('realmudhouse', -8, 14, 200, 1, { castShadow: false }),
  ],
};

const HUT = put('hut', 'realthatchhouse', v(0, 0, -13), { tall: 4.6, yaw: 0 });
const hens = [
  put('hen1', 'realhen', v(-1.6, 0, -6.2), { tall: 0.5, yaw: 60, clip: 'peck_idle2' }),
  put('hen2', 'realhen', v(-2.5, 0, -7.1), { tall: 0.46, yaw: 200, clip: 'peck_idle2' }),
];

/* ---------------------------------------------------------- 1: a town -- */

const t = P(1);
const TOWN = [
  hills('townGround', t, { inner: 30, height: 2.5, texture: 'plaster', tint: '#a2937c', seed: 4 }),
  build('townLane', 'path', t(0, 0.01, -20), { length: 60, width: 9, kerb: 0.1, surface: 'paving', repeat: 26, kerbColor: '#8f887b', tint: '#9c968c' }),
  put('townLeft1', 'realverandahouse', t(-11.5, 0, -12), { yaw: 90 }),
  put('townLeft2', 'realbrickshop', t(-11.5, 0, -23), { yaw: 90 }),
  put('townRight1', 'realoldhouse', t(12, 0, -12), { yaw: -90, tall: 6.2 }),
  put('townRight2', 'realbrickshop', t(11.5, 0, -24), { yaw: -90 }),
  put('townBack1', 'realbrickshop', t(-6, 0, 14), { yaw: 180, ...far }),
  put('townBack2', 'realoldhouse', t(7, 0, 15), { yaw: 180, ...far }),
  put('townFarL', 'realflatsfive', t(-24, 0, -40), { ...far }),
  put('townFarR', 'realflatsnine', t(28, 0, -46), { yaw: 90, ...far }),
  put('townScooter', 'realscooter', t(3.4, 0, -8.2), { yaw: 70 }),
  put('townCycle', 'realbicycle', t(-3.2, 0, -8.6), { yaw: -80 }),
  put('townLight1', 'realroadlight', t(-4.6, 0, -17), { ...far, castShadow: true }),
  put('townLight2', 'realroadlight', t(4.6, 0, -22), { yaw: 180, ...far, castShadow: true }),
  put('townPot1', 'realpottedplant', t(-2.4, 0, -10.8), { tall: 0.9 }),
  put('townPot2', 'realpottedplant', t(2.6, 0, -10.8), { tall: 0.9 }),
];
const PUCCA = put('pucca', 'realshophouse', t(0, 0, -14), { tall: 6, yaw: 0 });

/* ---------------------------------------------------------- 2: a city -- */

const c = P(2);
/** A car going up the street and round again. */
const car = {
  ...put('cityCar', 'realcar', c(-1.8, 0, 14), { yaw: 180 }),
  perform: tidy({ loop: [0, 10], path: [{ t: 0, at: c(-1.8, 0, 14), yaw: 180 }, { t: 10, at: c(-1.8, 0, -42), yaw: 180 }] }),
};
const CITY = [
  hills('cityGround', c, { inner: 40, height: 2, texture: 'plaster', tint: '#b9b5ad', seed: 7 }),
  build('cityStreet', 'path', c(0, 0.012, -30), { length: 80, width: 7, kerb: 0.12, surface: 'asphalt', repeat: 26, kerbColor: '#c9c4b8', lane: true }),
  put('cityLeft', 'realflatsfive', c(-19, 0, -14), { yaw: 90, ...far, castShadow: true }),
  put('cityRight', 'realflatsfive', c(19, 0, -16), { yaw: -90, ...far, castShadow: true }),
  put('cityBack1', 'realflatsnine', c(-30, 0, -60), far),
  put('cityBack2', 'realofficeblock', c(18, 0, -64), far),
  put('cityBack3', 'realhighrise', c(-4, 0, -80), { ...far, tall: 48 }),
  put('cityBehind1', 'realflatsfive', c(-14, 0, 22), { yaw: 180, ...far }),
  put('cityBehind2', 'realflatsnine', c(16, 0, 30), { yaw: 180, ...far }),
  put('cityLight1', 'realroadlight', c(-4.6, 0, -9), {}),
  put('cityLight2', 'realroadlight', c(4.6, 0, -18), { yaw: 180 }),
  put('cityAuto', 'realauto', c(1.8, 0, -14), { yaw: 0 }),
  car,
];
const FLATS = put('flats', 'realflatsfive', c(0, 0, -36), { tall: 12.5, yaw: 0, contact: false });

/* ---------------------------------------------------------- 3: a lake -- */

const l = P(3);
/** The houseboat rides the water: it rises and falls, and rolls a little. */
const HOUSEBOAT = {
  ...put('houseboat', 'realhouseboat', l(0.5, -0.35, -16), { long: 13, yaw: 0, contact: false }),
  perform: tidy({
    loop: [0, 6],
    path: [
      { t: 0, at: l(0.5, -0.35, -16), yaw: 0, stop: true },
      { t: 1.5, at: l(0.5, -0.25, -16), yaw: 1.2, stop: true },
      { t: 3, at: l(0.5, -0.35, -16), yaw: 0, stop: true },
      { t: 4.5, at: l(0.5, -0.27, -16), yaw: -1.2, stop: true },
      { t: 6, at: l(0.5, -0.35, -16), yaw: 0, stop: true },
    ],
  }),
};
/** A small boat rows slowly across in front of it. */
const rowboat = {
  ...put('lakeBoat', 'realboat', l(-14, -0.2, -9), { long: 3.6, yaw: 90, contact: false }),
  perform: tidy({ loop: [0, 20], path: [{ t: 0, at: l(-14, -0.2, -9), yaw: 90 }, { t: 20, at: l(14, -0.2, -9.5), yaw: 90 }] }),
};
/** A duck swimming to and fro on the water of place `p`. */
const duck = (id, p, x, z, dx, late) => ({
  ...put(id, 'realduck', p(x, -0.08, z), { tall: 0.6, yaw: 90, contact: false, castShadow: false }),
  perform: tidy({
    loop: [0, 16],
    path: [
      { t: 0, at: p(x, -0.08, z), yaw: 90 + late },
      { t: 8, at: p(x + dx, -0.08, z - 0.6), yaw: 90 + late },
      { t: 8.8, at: p(x + dx, -0.08, z - 0.6), yaw: 270 + late },
      { t: 16, at: p(x, -0.08, z), yaw: 270 + late },
    ],
  }),
});
const LAKE = [
  hills('lakeGround', l, { inner: 10, height: 4, texture: 'sand', tint: '#d9ccb4', seed: 21, arc: 200, facing: 180 }),
  build('lakeWater', 'waterbody', l(0, 0.03, -40), { shape: 'river', length: 260, width: 66, color: '#2d6f7e', flow: 0.03, mud: '#aeaa9e', swell: 0.04 }),
  put('lakeJetty', 'realjetty', l(7.5, -0.6, -4), { yaw: 25, contact: false }),
  ...[[-150, -90, 20], [0, -150, 0], [150, -90, -20]].map(([x, z, turn], i) =>
    ({ id: `lakeRange${i + 1}`, model: 'realrange', ...far, position: at(...l(x, -0.5, z)), rotation: `0 ${90 + turn} 0`, scale: '0.3 0.9 0.3' })),
  put('lakeTree1', 'realtree', l(-11, 0, 1), { tall: 9, yaw: 30 }),
  put('lakeTree2', 'realtree', l(12, 0, 3), { tall: 8, yaw: 120 }),
  put('lakeHouse', 'realoldhouse', l(-9, 0, 12), { yaw: 160, ...far }),
  rowboat,
  duck('lakeDuck1', l, -4.5, -6.5, 3, 0),
  duck('lakeDuck2', l, -5.4, -7.2, 3, 10),
];

/* ---------------------------------------------------------- 4: the snow -- */

const s = P(4);
const SNOWPLACE = [
  build('snowFloor', 'snowfloor', s(0, 0, 0), { radius: 150, lift: 0.04, sky: 0.3, color: '#cfdae6' }),
  ...[[0, -0.3, -88, 90], [89.9, -0.3, 3.1, 182], [3, -0.3, 85.9, 268], [-91.9, -0.3, 3.2, 358]].map(([x, y, z, turn], i) =>
    ({ id: `snowRange${i + 1}`, model: 'realrange', ...far, position: at(...s(x, y, z)), rotation: `0 ${turn} 0`, scale: '0.3 1 0.3' })),
  put('snowIgloo2', 'realigloo', s(-9, 0, -16), { tall: 2.2, yaw: 60 }),
  build('snowDrifts', 'drifts', s(0, 0.04, 6), { count: 20, inner: 7, outer: 32 }),
  build('snowFlakes', 'snowfall', s(0, 0, -6), { count: 260, radius: 10, speed: 0.4 }),
];
const IGLOO = put('igloo', 'realigloo', s(0.6, 0, -10), { tall: 2.6, yaw: -20 });

/* ----------------------------------------------------- 5: a desert camp -- */

const d = P(5);
const CAMP = [
  hills('campGround', d, { inner: 16, height: 5.5, texture: 'sand', tint: '#f0cf96', seed: 5, matte: false }),
  put('campTent2', 'realtent', d(-6.5, 0, -12), { tall: 2.2, yaw: 40 }),
  put('campTent3', 'realtent', d(6.8, 0, -13), { tall: 2.2, yaw: -30 }),
  build('campFire', 'campfire', d(-1.6, 0, -6.4), { radius: 0.5 }),
  put('campWood', 'realbonfire', d(-1.6, 0, -6.4), { tall: 0.45 }),
  {
    ...put('campCamel', 'realcamel', d(4.2, 0, -8), { tall: 2.2, yaw: -70 }),
    perform: tidy({
      path: [{ t: 0, at: d(4.2, 0, -8), yaw: -70, stop: true }],
      moves: { chew: { clip: 'Armature|Idle_01', speed: 1 } },
      play: [{ t: 0, move: 'chew' }],
    }),
  },
  put('campCot', 'realcharpai', d(-4.4, 0, -7.8), { tall: 0.5, yaw: 20 }),
  put('campBush1', 'realpricklypear', d(-9, 0, -5), { tall: 1 }),
  put('campBush2', 'realpricklypear', d(9.5, 0, -4), { tall: 1.1, yaw: 90 }),
  put('campAcacia1', 'realneem', d(-15, 0, -20), { tall: 5, yaw: 20 }),
  put('campAcacia2', 'realneem', d(17, 0, -8), { tall: 5.5, yaw: 140 }),
];
const TENT = put('tent', 'realtent', d(0.2, 0, -11), { tall: 2.8, yaw: 0 });

/* ------------------------------------------------ 6: houses on poles -- */

const n = P(6);
const STILTPLACE = [
  hills('stiltGround', n, { inner: 40, height: 9, texture: 'earth', tint: '#cdbbe0', seed: 31 }),
  build('stiltWater', 'waterbody', n(0, 0.03, -16), { shape: 'pond', radius: 9, stretch: 1.9, color: '#3d6b5e', mud: '#6d5a3e', rim: 1.6, trees: 0 }),
  ...[[-26, -28], [-9, -36], [12, -35], [27, -26], [-34, -4], [33, -2], [-24, 26], [22, 28]].map(([x, z], i) =>
    put(`stiltFar${i + 1}`, 'realjungletreefar', n(x, 0, z), { tall: 14, yaw: i * 53, ...far })),
  put('stiltNear1', 'realstilthouse', n(-13, 0, -24), { tall: 5.5, yaw: 40, ...far }),
  put('stiltBamboo1', 'realbamboo', n(-7.5, 0, -9), { tall: 6 }),
  put('stiltBamboo2', 'realbamboo', n(8.5, 0, -10), { tall: 6.5, yaw: 90 }),
  put('stiltBamboo3', 'realbamboo', n(11, 0, 2), { tall: 6, yaw: 30 }),
  put('stiltBanana', 'realbananaplant', n(-5.5, 0, -3), { tall: 3.4, contact: false }),
  put('stiltPalm', 'realpalm', n(-14, 0, -6), { tall: 9 }),
  duck('stiltDuck', n, -3.2, -11.5, 4.5, 0),
];
// The stilt house stands IN the edge of the pond: water under it, not earth.
const STILT = put('stilt', 'realstilthouse', n(0.4, 0, -16), { tall: 6.5, yaw: 0 });

/* ------------------------------------------------------- 7: a forest -- */

const f = P(7);
const FOREST = [
  hills('forestGround', f, { inner: 40, height: 6, texture: 'dryleaves', tint: '#bdd6f5', seed: 17 }),
  ...[[-24, -28], [-8, -36], [10, -35], [26, -24], [-30, 2], [31, 4], [-20, 24], [19, 26], [0, 34]].map(([x, z], i) =>
    put(`forestFar${i + 1}`, 'realjungletreefar', f(x, 0, z), { tall: 15, yaw: i * 47, ...far })),
  put('forestTree1', 'realjungletree', f(-12, 0, -14), { tall: 13, yaw: 40 }),
  put('forestTree2', 'realbigjungletree', f(13, 0, -12), { tall: 12, yaw: 200 }),
  put('forestTree5', 'realbigjungletree', f(-17, 0, -3), { tall: 11, yaw: 80 }),
  put('forestTree6', 'realjungletree', f(18, 0, -1), { tall: 12, yaw: 250 }),
  put('forestTree3', 'realjungletree', f(-10, 0, 9), { tall: 12, yaw: 120, castShadow: false }),
  put('forestTree4', 'realbigjungletree', f(11, 0, 10), { tall: 11, yaw: 300, castShadow: false }),
  put('forestFern1', 'realfern', f(-3.5, 0, -7), { tall: 0.9 }),
  put('forestFern2', 'realfern', f(3.8, 0, -7.5), { tall: 1, yaw: 120 }),
];
const TREEHOUSE = put('treehouse', 'realtreehouse', f(0, 0, -13), { tall: 12, yaw: 0 });

/* ------------------------------------------------------------ the steps -- */

const sign = signs(font, PLAN);

const STEPS = [
  {
    key: 'Houses', word: 'HOUSES', hindi: 'घर', color: COLOURS.houses, place: 0, things: [HUT, ...hens],
    say: { en: 'Hello kids! People live in many kinds of houses. Let us go and see them.', hi: 'नमस्ते बच्चो! लोग कई तरह के घरों में रहते हैं। चलो, उन्हें देखने चलें।' },
  },
  {
    key: 'Hut', word: 'HUT', hindi: 'झोपड़ी', color: COLOURS.hut, place: 0, things: [HUT, ...hens],
    say: { en: 'This is a hut. It is made of mud and straw.', hi: 'यह झोपड़ी है। यह मिट्टी और घास-फूस से बनी है।' },
  },
  {
    key: 'Pucca', word: 'PUCCA HOUSE', hindi: 'पक्का घर', color: COLOURS.pucca, place: 1, things: [...TOWN, PUCCA],
    sign: { y: 1.1 },
    say: { en: 'This is a pucca house. It is made of bricks and cement. It is strong.', hi: 'यह पक्का घर है। यह ईंट और सीमेंट से बना है। यह मज़बूत है।' },
  },
  {
    key: 'Flats', word: 'FLATS', hindi: 'फ़्लैट', color: COLOURS.flats, place: 2, things: [...CITY, FLATS],
    sign: { y: 9.6, z: -19, most: 2.4, widest: 14, card: 1.5, cardY: 11.2 },
    say: { en: 'These are flats. Many families live here, one above the other.', hi: 'ये फ़्लैट हैं। इनमें बहुत से परिवार एक के ऊपर एक रहते हैं।' },
  },
  {
    key: 'Boat', word: 'HOUSEBOAT', hindi: 'हाउसबोट', color: COLOURS.boat, place: 3, things: [...LAKE, HOUSEBOAT],
    say: { en: 'This is a houseboat. It floats on the water, and people live in it.', hi: 'यह हाउसबोट है। यह पानी पर तैरती है, और लोग इसमें रहते हैं।' },
  },
  {
    key: 'Igloo', word: 'IGLOO', hindi: 'इग्लू', color: COLOURS.igloo, place: 4, things: [...SNOWPLACE, IGLOO],
    say: { en: 'This is an igloo. It is made of blocks of ice and snow.', hi: 'यह इग्लू है। यह बर्फ़ के टुकड़ों से बना है।' },
  },
  {
    key: 'Tent', word: 'TENT', hindi: 'तंबू', color: COLOURS.tent, place: 5, things: [...CAMP, TENT],
    say: { en: 'This is a tent. It is made of cloth. People can carry it from place to place.', hi: 'यह तंबू है। यह कपड़े से बना है। लोग इसे एक जगह से दूसरी जगह ले जा सकते हैं।' },
  },
  {
    key: 'Stilt', word: 'STILT HOUSE', hindi: 'खंभों पर घर', color: COLOURS.stilt, place: 6, things: [...STILTPLACE, STILT],
    sign: { y: 1.0 },
    say: { en: 'This is a stilt house. It stands on tall poles, so the water stays below it.', hi: 'यह खंभों पर बना घर है। यह ऊँचे खंभों पर खड़ा है, ताकि पानी नीचे ही रहे।' },
  },
  {
    key: 'Tree', word: 'TREE HOUSE', hindi: 'पेड़ घर', color: COLOURS.tree, place: 7, things: [...FOREST, TREEHOUSE],
    sign: { y: 1.0 },
    say: { en: 'This is a tree house. It is built high up in a tree.', hi: 'यह पेड़ घर है। यह एक पेड़ पर ऊँचाई पर बना है।' },
  },
  {
    key: 'Bye', word: 'HOUSES', hindi: 'घर', color: COLOURS.houses, place: 7, things: [...FOREST, TREEHOUSE],
    sign: { y: 1.0 },
    say: { en: 'There are many kinds of houses. What kind of house do you live in?', hi: 'घर कई तरह के होते हैं। तुम किस तरह के घर में रहते हो?' },
  },
];

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, house: 9000 };

const BUDGET = {
  triangles: 900000,
  drawCalls: 560,
  distinctProps: 16,
  why:
    'Eight places in one lesson, 600 m apart, one place to a step: a village (the land), a town lane, a city street, a lake, the snow, a desert camp, a pond with stilt houses and a forest. ' +
    'The checker adds every place together, and twice over for the sun shadows; a step shows one place and its one house. ' +
    'The heaviest place is the city (a block of flats of 20,700 triangles with five far buildings) and the lake (the houseboat, 13,800, a jetty and three mountain ranges). ' +
    'The village needs its own props (two mud houses, a tiled house, walls, hay, a pump, a cot, banana plants and three acacias): a hut alone on bare earth is not a village.',
};

/* ---------------------------------------------------------------- write -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

STEPS.forEach((one, i) => {
  const more = one.sign ?? {};
  const name = sign(one.key, one.word, one.hindi, one.color, { x: one.place * S, y: more.y ?? 0, z: more.z ?? 0, ...(more.most ? { most: more.most } : {}), ...(more.widest ? { widest: more.widest } : {}), ...(more.card ? { card: more.card } : {}) });
  // A name over the flats: the card sits under the letters by its own gap, not the usual one.
  if (more.cardY !== undefined) {
    const card = name.find((thing) => thing.id === `hindi${one.key}`);
    const [x, , z] = card.position.split(' ');
    card.position = `${x} ${more.cardY} ${z}`;
  }
  for (const thing of [...name, ...one.things]) if (!objects.includes(thing)) objects.push(thing);
  step(one.say, i === 0 ? LENGTH.hello : LENGTH.house, {
    stand: at(one.place * S, 0, 0),
    show: [...name, ...one.things].map((thing) => thing.id),
  });
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Types of houses, each where it really stands. "Hello kids!" in a village of earth; then one house a step, and between houses the view goes dark and the child is in the next place: ' +
    'the HUT of mud and straw in the village, a PUCCA HOUSE of brick and cement in a town lane, a block of FLATS on a city street (a car drives up it), ' +
    'a HOUSEBOAT rocking on a lake under mountains (a small boat rows past, ducks swim), an IGLOO in falling snow, a TENT in a desert camp with a fire burning and a camel chewing, ' +
    'a STILT HOUSE on poles over a pond among bamboo, and a TREE HOUSE up in a forest tree. The last step asks the child what kind of house they live in. ' +
    'Each place but the village is a set of lesson things 600 m off along +x, shown only on its own step. Words, layout and the stage all come from tools/build/housetypes.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(STAGES_DIR, `${STAGE}.json`), `${JSON.stringify(STAGE_FILE, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`app/stages/${STAGE}.json, ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
