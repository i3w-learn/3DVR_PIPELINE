#!/usr/bin/env node
/**
 * Lay out the Hindi poem "मछली जल की रानी है" under the water of a village
 * pond, and write its place.
 *
 *   node tools/build/kavitamachhli.js
 *     writes app/stages/talab.json and app/lessons/hin-nur-kavita-machhli.json
 *
 * It follows the rhyme pattern (tools/lib/rhyme.js): a greeting, then one line
 * of the poem per step, the line's key word in solid letters (in English, as
 * every Hindi lesson names its things), the whole line on a caption card and
 * the key word in Hindi on a small card; the scene acts the line while it is
 * said; then the whole poem together. A Hindi poem is said in Hindi in every
 * language: the English, Marathi and Odia clips say the Hindi line, then its
 * meaning in their own words.
 *
 * The place (app/stages/talab.json): the child is under the clear water of a
 * village pond, on its muddy floor among water weeds, reeds and round stones,
 * with the surface rippling a metre and a half over their head and lotus
 * leaves floating on it. One goldfish, the queen of the water, does what the
 * poem says: swims about proudly; is scared off by a hand that comes down
 * into the water; is lifted OUT by the hand, gasps and flaps for a moment,
 * and is put straight back, and swims off happy. Nothing dies: the next step
 * says why the fish must stay in the water ("पानी ही उसका घर है").
 *
 * The words are written HERE, in Hindi and English; Marathi and Odia come
 * from raw/translations/ (keyed by the English). A clip is named after its
 * step, so adding or moving a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-nur-kavita-machhli';
const STAGE = 'talab';

/** The poem: as it is printed, and as the English voice is to say it. */
const LINE = {
  one: { hi: 'मछली जल की रानी है,', roman: 'Machhli jal ki rani hai,', means: 'the fish is the queen of the water.' },
  two: { hi: 'जीवन उसका पानी है।', roman: 'Jeevan uska paani hai.', means: 'water is her life.' },
  three: { hi: 'हाथ लगाओ डर जाएगी,', roman: 'Haath lagaao, dar jaayegi,', means: 'touch her, and she gets scared.' },
  four: { hi: 'बाहर निकालो मर जाएगी।', roman: 'Baahar nikaalo, mar jaayegi.', means: 'take her out, and she cannot live.' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[,.]$/, '')} — ${l.means}` });

/** The surface of the pond, over the child's head (their eyes are at 1.25 m). */
const SURFACE = 2.75;
/** Where the words hang: in the clear water in front, below the surface. */
const ROW = { word: { y: 2.12, z: -5 }, caption: { y: 1.6, z: -4.9 }, hindi: { y: 1.2, z: -4.85 } };
/** The fish (and the hand that comes for her) swim this much lower than first written, so she is seen under the cards and never in front of them. */
const LOWER = 0.22;
const low = (y) => (y < SURFACE - 0.3 ? Math.round((y - LOWER) * 100) / 100 : y);

/* ------------------------------------------------------------ the fish -- */

// Drawn big: she is the queen, and the one thing the poem is about.
const FISH = { model: 'realgoldfish', scale: 2.4, nose: 0 };
const swim = (speed = 1.1) => ({ swim: { clip: 'Scene', speed } });

/** The queen, doing one step's part. `path` is [t, x, y, z, more]. */
function fish(id, path, { speed = 1.1, loop, play } = {}) {
  const perform = {
    moves: { swim: { clip: 'Scene', speed }, flap: { clip: 'Scene', speed: 3.2 } },
    play: play ?? [{ t: 0, move: 'swim' }],
    bank: 0.4, climb: 0.5, nose: FISH.nose,
    path: path.map(([t, x, y, z, more]) => ({ t, at: [x, low(y), z], ...more })),
  };
  if (loop) perform.loop = loop;
  const [, x, y, z] = path[0];
  return { id, model: FISH.model, position: at(x, low(y), z), scale: `${FISH.scale} ${FISH.scale} ${FISH.scale}`, contact: false, perform };
}

/** A lazy round in front of the child, `r` metres wide, starting at angle `a0`, once every `every` seconds. */
function round(cx, cy, cz, r, every, a0 = 0, n = 8) {
  const path = [];
  for (let i = 0; i <= n; i += 1) {
    const a = a0 + (i / n) * Math.PI * 2;
    path.push([(i / n) * every, cx + r * Math.cos(a), cy + 0.12 * Math.sin(a * 2), cz + r * 0.6 * Math.sin(a)]);
  }
  return path;
}

/** Where the hand comes into the water: to the right of the words, near enough to see the fish in it. */
const HX = 1.5, HZ = -3.1;

/** The hand: where the palm is, when. Its fingers point at the child, the arm going up and away. */
function hand(id, path) {
  return {
    id, build: 'kavitahand', contact: false, castShadow: false,
    position: at(path[0][1], low(path[0][2]), path[0][3]), scale: '2.6 2.6 2.6',
    perform: { path: path.map(([t, x, y, z, more]) => ({ t, at: [x, low(y), z], yaw: 180, pitch: -12, stop: true, ...more })) },
  };
}

const STEPS = [
  {
    key: 'Hello', title: true,
    say: {
      hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: मछली जल की रानी है।',
      en: 'Hello kids! Let\'s say a Hindi poem: Machhli jal ki rani hai — the fish is the queen of the water.',
    },
    fish: fish('fishHello', round(0.2, 0.95, -3.2, 1.6, 12, 0, 10), { loop: [0, 12], speed: 0.9 }),
  },
  {
    key: 'Queen', word: 'QUEEN', hindi: 'रानी', ink: '#ffb347', side: '#c96a12', line: LINE.one,
    // She sweeps in from the weeds on the left, proud, and turns to show herself to the child.
    fish: fish('fishQueen', [
      [0, -3.2, 1.2, -4.2], [2, -1.6, 1.05, -3.0], [3.6, -0.2, 0.92, -2.3], [5, 0.9, 0.9, -2.5],
      [6.4, 0.6, 0.95, -2.0, { yaw: 170, stop: true }], [8.4, 0.6, 0.97, -2.0, { yaw: 190, stop: true }],
      [10, -0.6, 1.0, -2.8],
    ], { speed: 0.9 }),
  },
  {
    key: 'Water', word: 'WATER', hindi: 'पानी', ink: '#5fc8ff', side: '#1f7ab8', line: LINE.two, shoal: true,
    // A figure of eight through the clear water and the bubbles: this is where she lives.
    fish: fish('fishWater', [
      [0, -0.6, 1.0, -2.8], [1.5, 0.8, 1.2, -2.3], [3, 1.6, 0.9, -3.3], [4.5, 0.4, 0.8, -3.6],
      [6, -1.0, 1.05, -2.6], [7.5, -1.7, 0.9, -3.4], [9, -0.4, 0.95, -3.3], [10.5, 0.8, 1.15, -2.4],
    ], { loop: [0, 10.5] }),
  },
  {
    key: 'Hand', word: 'HAND', hindi: 'हाथ', ink: '#ff9e80', side: '#c4502e', line: LINE.three,
    // She noses about in front; a hand comes down through the surface; she darts off fast.
    fish: fish('fishHand', [
      [0, -0.2, 0.95, -2.8], [1.4, HX - 0.15, 0.95, HZ + 0.1, { stop: true, yaw: 150 }], [2.4, HX - 0.1, 0.93, HZ + 0.05, { stop: true, yaw: 210 }],
      [2.9, HX - 0.6, 1.0, HZ - 0.3], [3.6, -2.4, 1.1, -4.4], [4.4, -3.6, 1.0, -5.6], [7, -2.2, 0.9, -4.6], [9, -1.2, 0.9, -3.6],
    ], { speed: 1, play: [{ t: 0, move: 'swim' }, { t: 2.8, move: 'flap', fade: 0.1 }, { t: 4.6, move: 'swim', fade: 0.6 }] }),
    hand: hand('handScare', [
      [0, HX, SURFACE + 0.9, HZ], [0.6, HX, SURFACE + 0.8, HZ], [2.6, HX, 1.25, HZ], [4.6, HX, 1.25, HZ], [6.4, HX, SURFACE + 0.9, HZ],
    ]),
    rings: [[1.0, HX, HZ], [5.9, HX, HZ]],
  },
  {
    key: 'Out', word: 'OUT', hindi: 'बाहर', ink: '#ffd23f', side: '#b88a00', line: LINE.four,
    // The hand comes under her, cups her, lifts her OUT through the surface; she gasps and
    // flaps there for a moment; at once the hand puts her back, and she swims away, happy.
    fish: fish('fishOut', [
      [0, -0.9, 0.95, -2.8], [1.6, HX, 1.05, HZ, { stop: true, yaw: 90 }], [2.6, HX, 1.06, HZ, { stop: true, yaw: 90 }],
      [3.8, HX, SURFACE + 0.4, HZ + 0.3, { stop: true, yaw: 90, roll: 30 }], [5.0, HX, SURFACE + 0.44, HZ + 0.3, { stop: true, yaw: 90, roll: -25 }],
      [6.0, HX, 1.15, HZ, { stop: true, yaw: 90 }], [6.6, HX - 0.3, 1.05, HZ - 0.2], [8, -1.2, 1.15, -4.2], [9.5, -1.6, 1.0, -3.2], [11, -0.4, 0.95, -2.8],
    ], { play: [{ t: 0, move: 'swim' }, { t: 2.6, move: 'flap', fade: 0.2 }, { t: 6.4, move: 'swim', fade: 0.5 }] }),
    hand: hand('handOut', [
      [0, HX, SURFACE + 0.9, HZ], [0.4, HX, SURFACE + 0.8, HZ], [2.0, HX, 0.98, HZ], [2.6, HX, 0.98, HZ],
      [3.8, HX, SURFACE + 0.3, HZ, { pitch: -38 }], [5.0, HX, SURFACE + 0.34, HZ, { pitch: -38 }], [6.0, HX, 1.07, HZ], [6.5, HX, 1.07, HZ], [8, HX, SURFACE + 0.9, HZ],
    ]),
    rings: [[0.9, HX, HZ], [3.5, HX, HZ], [5.7, HX, HZ], [7.6, HX, HZ]],
  },
  {
    key: 'Home', word: 'HOME', hindi: 'घर', ink: '#7ee08a', side: '#2f8f3c', captionText: 'पानी ही उसका घर है।', shoal: true,
    say: {
      hi: 'इसलिए मछली को पानी में ही रहने दो। पानी ही उसका घर है।',
      en: 'So let the fish stay in the water. Water is her home.',
    },
    fish: fish('fishHome', round(0, 1.0, -3.0, 1.4, 9, Math.PI, 10), { loop: [0, 9] }),
  },
  {
    key: 'Together', together: true,
    say: {
      hi: `अब सब मिलकर बोलो! ${LINE.one.hi} ${LINE.two.hi} ${LINE.three.hi} ${LINE.four.hi}`,
      en: 'Now let\'s say it all together! Machhli jal ki rani hai, jeevan uska paani hai. Haath lagaao, dar jaayegi, baahar nikaalo, mar jaayegi.',
    },
    fish: fish('fishTogether', round(0, 0.75, -2.7, 1.9, 13, 0, 10), { loop: [0, 13], speed: 0.9 }),
  },
  {
    key: 'Bye', word: 'BYE', hindi: 'टाटा', ink: '#ffb347', side: '#c96a12', captionText: 'टाटा, मछली रानी!',
    say: { hi: 'शाबाश बच्चो! टाटा, मछली रानी!', en: 'Well done, kids! Bye-bye, fish queen!' },
    // She looks at the child, then swims slow rounds close by to the end. (She used to swim off at once, and the pond was empty for most of the goodbye.)
    fish: fish('fishBye', [[0, 0.2, 0.95, -2.12, { yaw: 180, stop: true }], [2.2, 0.2, 0.97, -2.12, { yaw: 180, stop: true }],
      ...round(0.2, 0.95, -2.9, 1.3, 10, Math.PI / 2, 10).map(([t, ...rest]) => [t + 3.2, ...rest])], { loop: [3.2, 13.2], speed: 0.9 }),
  },
];

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'Under the clear water of a village pond (तालाब), for the poem "मछली जल की रानी है". The child stands on the muddy floor among round stones, water weeds and reeds; ' +
    'the surface ripples a metre and a half over their head, lit from above, with lotus leaves and flowers floating on it; light comes down through it in shafts and plays on the mud. ' +
    'Everything further than a stone\'s throw fades into green water, and that fading is what says "under water". No grass, no sea: pond weed, reeds, lotus. ' +
    'WRITTEN BY tools/build/kavitamachhli.js: change the place there, not here.',
  sky: { space: true },
  ground: { color: 'earth_color.jpg', normal: 'earth_normal.jpg', rough: 'earth_rough.jpg', ao: 'earth_ao.jpg', repeat: 30 },
  sun: {
    position: '-4 13 3',
    color: '#e6f7dc',
    intensity: 1.5,
    _comment: 'Straight down through the surface, a little from the child\'s left: the fish\'s shadow lies on the mud just beside it.',
  },
  light: { sky: '#a8d8c4', ground: '#3a5a3a', intensity: 0.42 },
  fog: { color: '#2c6652', near: 3, far: 30 },
  shadows: true,
  shadow: { extent: 12, mapSize: 2048, centre: '0 0 -3' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    { build: 'seawater', position: '0 -0.8 0', contact: false, castShadow: false, params: { deep: '#1c5142', shallow: '#4f9a80', sand: '#5f5a40' } },
    { build: 'path', position: '0 0.004 -2', contact: false, castShadow: false, params: { length: 40, width: 40, kerb: 0, surface: 'earth', tint: '#8f8c6a', repeat: 16 } },
    { build: 'pondsurface', position: `0 ${SURFACE} -2`, contact: false, castShadow: false, params: { radius: 16, color: '#bdf0da', opacity: 0.5, pads: 22 } },
    { build: 'caustics', position: '0 0 -3', contact: false, castShadow: false, params: { radius: 12, strength: 0.24, color: '#eaffd8' } },
    { build: 'sunrays', position: '0 0 -8', contact: false, castShadow: false, params: { count: 8, width: 18, height: 4, color: '#e6ffe0', opacity: 0.14 } },
    { build: 'bubbles', position: '0 0 0', contact: false, castShadow: false, params: { count: 50, radius: 9, ceiling: SURFACE - 0.1, speed: 0.4, size: 0.06 } },
    // Weed and reeds all round, close enough to be plants and not a painted wall.
    { build: 'treeline', position: '0 0 0', contact: false, castShadow: false, params: { model: 'realseaweedclump', count: 38, inner: 3.6, outer: 16, height: 1.1, seed: 3 } },
    { build: 'treeline', position: '0 0 0', contact: false, castShadow: false, params: { model: 'realcattail', count: 22, inner: 5, outer: 15, height: 2.3, seed: 8 } },
    { model: 'realreeds', position: '-4.6 0 -5.8', rotation: '0 30 0', scale: '1 1.2 1', castShadow: false },
    { model: 'realreeds', position: '4.8 0 -6.4', rotation: '0 -20 0', scale: '1 1.25 1', castShadow: false },
    { model: 'realreeds', position: '-5.5 0 3.5', rotation: '0 160 0', scale: '1 1.2 1', castShadow: false },
    // Round stones on the floor, and two big ones.
    { model: 'realrocks', position: '-1.9 0 -3.4', rotation: '0 40 0', scale: '1.2 1.2 1.2', castShadow: false },
    { model: 'realrocks', position: '2.1 0 -3.9', rotation: '0 200 0', scale: '1.3 1.3 1.3', castShadow: false },
    { model: 'realrocks', position: '-3.6 0 -0.8', rotation: '0 110 0', scale: '1.5 1.5 1.5', castShadow: false },
    { model: 'realrocks', position: '3.4 0 0.9', rotation: '0 280 0', scale: '1.4 1.4 1.4', castShadow: false },
    { model: 'realboulder', position: '-2.9 -0.1 -5.6', rotation: '0 70 0', scale: '2.2 1.3 2.0' },
    { model: 'realboulder', position: '3.3 -0.1 -6.2', rotation: '0 200 0', scale: '2.4 1.5 2.1' },
    { model: 'realboulder', position: '6.5 -0.2 2.5', rotation: '0 130 0', scale: '2.6 1.8 2.6', castShadow: false },
    { model: 'realboulder', position: '-7 -0.2 1.5', rotation: '0 310 0', scale: '2.4 1.8 2.4', castShadow: false },
    // A water fern or two close by.
    { model: 'realfern', position: '-1.6 0 -1.6', rotation: '0 40 0', scale: '0.7 0.7 0.7', castShadow: false },
    { model: 'realfern', position: '1.9 0 -1.2', rotation: '0 160 0', scale: '0.65 0.65 0.65', castShadow: false },
    // Lotus leaves and flowers floating on the surface overhead.
    ...[[-3.4, -4.2, 2.2], [3.6, -5.6, 2.4], [-2.6, 1.4, 2]].map(([x, z, s], i) => ({
      model: 'reallotus', position: `${x} ${SURFACE - 0.04} ${z}`, rotation: `0 ${i * 57} 0`, scale: `${s} ${s} ${s}`, castShadow: false,
    })),
    { build: 'shoal', position: '0 1.6 -11', contact: false, castShadow: false, params: { count: 24, across: 10, deep: 3, size: 0.26, color: '#c8c8b4', back: '#6f7a62', seed: 4 } },
  ],
};

const BUDGET = {
  distinctProps: 10,
  triangles: 200000,
  drawCalls: 150,
  why:
    'A pond floor is made of many small plants and stones: weed and reed clumps all round (cheap, a few hundred triangles each), round stones, boulders, ferns and floating lotus. ' +
    'The goldfish is about 7,000 triangles and only one is ever shown, but each step has its own copy of it and the checker adds all eight at once and doubles them for shadows; ' +
    'the hand, the surface, the water, the light and the far shoal are drawn in code. Measured in the browser, a step draws well under 150,000.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

// Two small lamps just in front of the cards: under green water they read grey.
const lamps = [-1.3, 1.3].map((x, i) => ({
  id: `cardLamp${i + 1}`, build: 'cardlamp', contact: false, castShadow: false,
  params: { intensity: 2.4, reach: 1.7 },
  position: at(x, 1.8, -4.2),
}));
objects.push(...lamps);

const title = [
  ...keyWord(font, 'wordTitle', 'FISH', '#ffb347', { y: ROW.word.y, z: ROW.word.z, side: '#c96a12' }),
  caption('captionTitle', 'मछली जल की रानी है', 0, ROW.caption.y, ROW.caption.z, 0.34),
  hindiCard('hindiTitle', 'मछली', 0, ROW.hindi.y, ROW.hindi.z),
];
objects.push(...title);

const verse = [LINE.one, LINE.two, LINE.three, LINE.four].map((l, i) => caption(`captionVerse${i + 1}`, l.hi, 0, 2.3 - i * 0.37, -4.9, 0.28));
objects.push(...verse);

for (const s of STEPS) {
  const shown = [...lamps, s.fish];
  objects.push(s.fish);

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { y: ROW.word.y, z: ROW.word.z, side: s.side }),
      caption(`caption${s.key}`, s.captionText ?? s.line.hi, 0, ROW.caption.y, ROW.caption.z, 0.32),
      hindiCard(`hindi${s.key}`, s.hindi, 0, ROW.hindi.y, ROW.hindi.z),
    ];
    objects.push(...named);
    shown.push(...named);
  }
  if (s.hand) { objects.push(s.hand); shown.push(s.hand); }
  if (s.rings) {
    const rings = {
      id: `rings${s.key}`, build: 'pondsurface', contact: false, castShadow: false,
      position: at(0, SURFACE - 0.01, -2),
      params: { radius: 0.01, opacity: 0, rings: s.rings.map(([t, x, z]) => `${t} ${x} ${z}`).join('; ') },
    };
    objects.push(rings);
    shown.push(rings);
  }

  const say = s.say ?? lineSay(s.line);
  step(say, rhymeLength(say.hi, s.together ? 3000 : s.hand ? 2500 : 1500), { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "मछली जल की रानी है", a line a step, under the water of a village pond. A goldfish, the queen of the water, swims proudly (QUEEN), ' +
    'loops through the water that is her life (WATER), darts off from a hand that comes down into the water (HAND), is lifted OUT, gasps and flaps, ' +
    'and is put straight back and swims off happy (OUT); then "पानी ही उसका घर है" (HOME), the whole poem together, and bye. ' +
    'Each line: key word in solid letters, the line on a caption card, the word in Hindi. Said in Hindi in every language, with the meaning after it in English, Marathi and Odia. ' +
    'Words and layout come from tools/build/kavitamachhli.js (the pattern is in tools/lib/rhyme.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; app/stages/${STAGE}.json`);
