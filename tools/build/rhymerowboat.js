#!/usr/bin/env node
/**
 * Lay out the rhyme "Row, Row, Row Your Boat" on a stream: the child sits in
 * a little rowing boat, and the boat really goes down the stream.
 *
 *   node tools/build/rhymerowboat.js     writes app/stages/streamride.json and
 *                                        app/lessons/eng-nur-rhyme-rowboat.json
 *
 * Follows the rhyme pattern of tools/build/rhymetwinkle.js (the rules are in
 * tools/lib/rhyme.js): "Hello kids!" under the title, then one line of the
 * rhyme a step with its key word in solid letters, the line on a caption
 * card and the word in Hindi; the scene acts the line; then the whole rhyme
 * together.
 *
 * Here: the child sits in the boat (`riverboat`, the river lesson's boat,
 * `aboard`) with two oars that row by themselves (`rowoars`, drawn in
 * app/src/builders/rhymeplay.js). It is a ride (travel.js): the land slides
 * past at a walking pace while the child stays in the boat, so palms,
 * bamboo, banana plants and a few village huts go by on both banks. The words
 * ride in the boat with the child, a little ahead over the bow.
 *
 *   Hello    the boat waits at the start, oars resting
 *   ROW      the oars begin to row and the boat sets off
 *   STREAM   gently down the stream: a mother duck and her ducklings
 *            paddle past the other way
 *   MERRILY  happy splashes: a splash off each oar blade at every stroke,
 *            and fish leap out of the water and back in beside the boat
 *   DREAM    the light goes soft and golden (`skytime`, afternoon to sunset)
 *   then the whole rhyme together in the golden light, and the boat comes
 *   gently to rest for "bye bye".
 *
 * How far the boat goes in a step (`stand`) is its pace times the step's
 * length, so it never has to hurry. When the voice is recorded and the step
 * lengths change (`content:timing`), run this tool again so the stands
 * follow.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-rhyme-rowboat';
const STAGE = 'streamride';
const STAGE_FILE = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);

const LINE = {
  one: 'Row, row, row your boat,',
  two: 'Gently down the stream.',
  three: 'Merrily, merrily, merrily, merrily,',
  four: 'Life is but a dream.',
};

/** Metres a second the boat glides: a slow walk. */
const PACE = 0.5;
/** Strokes a second. */
const RATE = 0.45;
/** The top of the water, in the land's metres (realwater.js). */
const WATER = 0.075;

/* ------------------------------------------------------------ the place -- */

/** A random that is the same every run. */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The stream is 8 m wide, along z; its banks are at x = ±4. */
const HALF = 4;

function banks() {
  const random = seeded(11);
  const r = (a, b) => a + (b - a) * random();
  /** Each kind of thing is one `planted` batch: fetched once, drawn in all its places at once. */
  const spots = { realpalm: [], realbamboo: [], realbananaplant: [], far: [], realmudhouse: [] };
  const put = (model, x, z, size, turn = r(0, 360)) => spots[model].push(`${x.toFixed(2)} ${z.toFixed(2)} ${size.toFixed(2)} ${Math.round(turn)}`);
  // Trees in turns along both banks, from just behind the start to past the end of the ride.
  // Palms, bamboo and banana plants: clean shapes a child knows (the hanging jungle trees looked like a tangle from the boat).
  const TREES = ['realpalm', 'realbamboo', 'realpalm', 'realbananaplant', 'realpalm', 'realbamboo'];
  let i = 0;
  for (let z = 6; z > -40; z -= 5.2) {
    for (const side of [-1, 1]) {
      const model = TREES[(i += 1) % TREES.length];
      const low = model === 'realbananaplant';
      put(model, side * r(HALF + (low ? 1.6 : 1.2), HALF + (low ? 2.6 : 3.2)), z + r(-1.6, 1.6), model === 'realbamboo' ? r(0.8, 1.05) : r(0.9, 1.25));
    }
  }
  // A few big dark mango trees farther back, so the banks are not a single line (four: each is 4,000 triangles).
  for (const [side, z] of [[-1, -5], [1, -13], [-1, -24], [1, -33]]) put('far', side * r(HALF + 9, HALF + 13), z + r(-1.5, 1.5), r(1.2, 1.5));
  // A few village huts back from the banks.
  for (const [x, z, turn] of [[-14, -9, 90], [14.5, -21, -90], [-15, -33, 90]]) put('realmudhouse', x, z, 0.85, turn);
  // The far trees throw no shadow, to keep the drawing light.
  const quiet = new Set(['far']);
  return Object.entries(spots).map(([kind, list]) => ({
    build: 'planted', position: '0 0 0', contact: false, castShadow: !quiet.has(kind),
    params: { model: kind === 'far' ? 'realmangotreedeep' : kind, spots: list.join(', ') },
  }));
}

const stage = {
  id: STAGE,
  _comment:
    'A stream through a village in the tropics: red-brown earth banks, palms, bamboo and banana plants, dark mango trees and village houses set back, wooded hills all round. ' +
    'The child sits in a small rowing boat (the river lesson\'s boat) and the land slides past (travel.js `ride`). The boat and the oars ride with the child (`aboard`). ' +
    'The sun is high and to the left so the trees throw clear shadows across the banks and the water. Made for "Row, Row, Row Your Boat" (tools/build/rhymerowboat.js).',
  sky: { hdri: 'cloudy.jpg', intensity: 1.0, turn: 150 },
  ground: { color: 'earth_color.jpg', normal: 'earth_normal.jpg', rough: 'earth_rough.jpg', ao: 'earth_ao.jpg', repeat: 70 },
  sun: { position: '-8 11 -3', color: '#fff1d6', intensity: 2.2 },
  light: { sky: '#dfe7ee', ground: '#6b5a40', intensity: 0.5 },
  fog: { color: '#cfd6dc', near: 26, far: 95 },
  shadows: true,
  shadow: { extent: 10, mapSize: 2048, centre: '0 0 -3' },
  start: { position: '0 1.345 0', facing: 0 },
  props: [
    {
      build: 'waterbody', castShadow: false, contact: false, position: at(0, 0, -30), rotation: '0 90 0',
      _comment: 'The stream: a strip of water 8 m wide running away from the child, turned to lie along the way the boat goes.',
      params: { shape: 'river', length: 140, width: HALF * 2, color: '#2b5a5c', flow: 0.25, mud: '#5f4c34', rim: 1.4, trees: 0 },
    },
    {
      build: 'riverboat', aboard: true, contact: false,
      _comment: 'The boat, carried with the child: its floor just over the water.',
      position: at(0, -0.56 + WATER + 0.07, -0.98), rotation: '0 180 0', scale: '1.4 1.4 1.4',
    },
    ...[-1, 1].map((side) => ({
      build: 'path', contact: false, castShadow: false, position: at(side * (HALF + 1.2 + 24), 0.004, -30),
      _comment: 'The bank: red-brown earth, not a yellow lawn.',
      params: { length: 150, width: 48, kerb: 0, surface: 'earth', tint: '#9c6b4b', repeat: 30 },
    })),
    ...banks(),
    {
      build: 'hills', contact: false, castShadow: false, position: '0 0 -15',
      _comment: 'Wooded hills all round, so the land does not run flat to the edge of the world.',
      params: { radius: 78, count: 18, height: 13, width: 30, color: '#3f6a3a', haze: '#9fb49a', seed: 5 },
    },
  ],
};

/* ----------------------------------------------------------- the lesson -- */

/** The words ride with the child, ahead over the bow and a little to the left, so the stream ahead shows to the right of them. */
const TEXT = { x: -0.9, word: 2.25, caption: 1.72, hindi: 1.32, z: -4.4 };

/** Things that ride with the child do not pop in from where they were: they are just there. */
const aboard = (things) => things.map(({ arrive, ...thing }) => ({ ...thing, aboard: true }));

/** The sky: afternoon, held; going golden for the dream; golden after. */
const sky = (id, from, to, over = 1, wait = 0) => ({
  id, build: 'skytime', contact: false, castShadow: false, position: '0 0 0',
  params: { from, to, over, wait, stars: 0 },
});

const oars = (id, { rowing = true, ease = false, phase = 0 } = {}) => ({
  id, build: 'rowoars', aboard: true, contact: false, position: at(0, WATER + 0.07, 0),
  params: { rowing, ease, phase, rate: RATE, from: 0.6, wide: 0.6, y: 0.62, z: -1.5 },
});

/** The hour the dream ends at: the sun low and golden but still up, so the banks and the cards are not dark. */
const DUSK = 17.7;

const STEPS = [
  {
    key: 'Hello', title: true, still: true, oars: { rowing: false },
    say: { en: 'Hello kids! Let\'s say a rhyme: Row Row Row Your Boat.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Row Row Row Your Boat.' },
    sky: [15.5, 15.5],
  },
  {
    key: 'Row', word: 'ROW', hindi: 'नाव चलाओ', ink: '#e25a00', side: '#8a3600', line: LINE.one,
    say: rhymeSay(LINE.one, 'नाव चलाओ, नाव चलाओ,'),
    oars: { ease: true }, sky: [15.5, 15.5],
  },
  {
    key: 'Stream', word: 'STREAM', hindi: 'धारा', ink: '#1557d6', side: '#0b2f7a', line: LINE.two,
    say: rhymeSay(LINE.two, 'धीरे-धीरे धारा के साथ।'),
    sky: [15.5, 15.5], ducks: true,
  },
  {
    key: 'Merrily', word: 'MERRILY', hindi: 'खुशी-खुशी', ink: '#d6156f', side: '#7d0c41', line: LINE.three,
    say: rhymeSay(LINE.three, 'खुशी-खुशी, खुशी-खुशी,'),
    sky: [15.5, 15.5], fish: true, splashes: true, extra: 1600,
  },
  {
    key: 'Dream', word: 'DREAM', hindi: 'सपना', ink: '#7b2fbe', side: '#451a6e', line: LINE.four,
    say: rhymeSay(LINE.four, 'जीवन है एक सपना।'),
    sky: [15.5, DUSK, 4.5, 0.4], extra: 1800,
  },
  {
    key: 'Together', together: true,
    say: {
      en: "Now let's say it all together! Row, row, row your boat, gently down the stream. Merrily, merrily, merrily, merrily, life is but a dream.",
      hi: 'अब सब मिलकर बोलो! Row, row, row your boat, gently down the stream. Merrily, merrily, merrily, merrily, life is but a dream.',
    },
    sky: [DUSK, DUSK], extra: 2500,
  },
  {
    key: 'Bye', bye: true, stop: true, oars: { rowing: false },
    say: { en: 'Well done, kids! Bye bye, little boat!', hi: 'शाबाश बच्चो! टाटा, छोटी नाव!' },
    sky: [DUSK, DUSK],
  },
];

const BUDGET = {
  distinctProps: 8,
  triangles: 140000,
  why:
    'A stream is known by its banks going by: palms, bamboo and banana plants in turns along both sides for the forty metres of the ride, four dark mango trees behind them (no shadows), ' +
    'three village houses set back, the boat, a mother duck with two ducklings, and two leaping fish. The water, the oars and the splashes are drawn in code.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

// The sun is ahead of the boat, so the cards face away from it: a small lamp in front of them, riding with the boat.
const lamps = aboard([{
  id: 'cardLamp', build: 'cardlamp', contact: false, castShadow: false,
  params: { intensity: 2.6, reach: 2.6 },
  position: at(TEXT.x, 1.8, TEXT.z + 1.15),
}]);
objects.push(...lamps);

const title = aboard([
  ...keyWord(font, 'wordTitle', 'ROW YOUR BOAT', '#cf1414', { x: TEXT.x, y: TEXT.word, z: TEXT.z, most: 0.4, widest: 2.6, side: '#7a0c0c' }),
  caption('captionTitle', 'Row, Row, Row Your Boat', TEXT.x, TEXT.caption, TEXT.z, 0.22),
  hindiCard('hindiTitle', 'नाव चलाओ', TEXT.x, TEXT.hindi, TEXT.z),
]);
objects.push(...title);

const verse = aboard(Object.values(LINE).map((text, i) => caption(`captionVerse${i + 1}`, text, TEXT.x, 2.35 - i * 0.32, TEXT.z, 0.21)));
objects.push(...verse);

const bye = aboard([
  ...keyWord(font, 'wordBye', 'BYE BYE', '#cf1414', { x: TEXT.x, y: TEXT.word, z: TEXT.z, most: 0.45, widest: 2.4, side: '#7a0c0c' }),
  hindiCard('hindiBye', 'टाटा', TEXT.x, TEXT.caption, TEXT.z),
]);
objects.push(...bye);

/** Each step's own objects, kept to be placed once the step lengths are known. */
const later = [];

for (const s of STEPS) {
  const shown = [...lamps];
  const theSky = sky(`sky${s.key}`, ...s.sky);
  const theOars = oars(`oars${s.key}`, s.oars ?? {});
  objects.push(theSky, theOars);
  shown.push(theSky, theOars);

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.bye) shown.push(...bye);
  if (s.word) {
    const named = aboard([
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { x: TEXT.x, y: TEXT.word, z: TEXT.z, side: s.side, widest: 2.4 }),
      caption(`caption${s.key}`, s.line, TEXT.x, TEXT.caption, TEXT.z, 0.21),
      hindiCard(`hindi${s.key}`, s.hindi, TEXT.x, TEXT.hindi, TEXT.z),
    ]);
    objects.push(...named);
    shown.push(...named);
  }
  step(s.say, rhymeLength(s.say.en, s.together ? 2500 : s.extra ?? 1200), { show: ids(shown) });
  later.push({ s, shown, theOars });
}

/* Now the lengths are known: where the boat is, where each stroke is, and the things met on the way. */
let gone = 0;
let stroke = 0;
const DUCK = { clip: 'walk', speed: 0.7 };
later.forEach(({ s, shown, theOars }, i) => {
  const seconds = steps[i].duration / 1000;
  const startZ = -gone;
  theOars.params.phase = Math.round((stroke % 1) * 1000) / 1000;
  if (!s.still && !s.stop) {
    gone += PACE * seconds;
    // A stroke goes on from one step to the next; the first one starts at `from`.
    stroke += (s.oars?.ease ? seconds - theOars.params.from : seconds) * RATE;
  }
  if (!s.still) steps[i].stand = `0 0 ${(-gone).toFixed(2)}`;

  // Gently down the stream: a mother duck and two ducklings paddle up the stream past the boat, on its right.
  if (s.ducks) {
    const family = [[2.2, 0, 2], [2.75, 1.3, 1.1], [1.75, 2.1, 1.1]];
    family.forEach(([x, behind, size], k) => {
      const meet = startZ - 2.6 - PACE * 4;
      const from = [x, WATER - 0.1, meet - 7 - behind];
      const to = [x, WATER - 0.1, meet + 5 - behind];
      const duck = {
        id: `duck${k + 1}`, model: 'realduck', contact: false, position: at(...from), scale: at(size, size, size),
        perform: { moves: { swim: DUCK }, play: [{ t: 0, move: 'swim' }], path: [{ t: 0, at: from, yaw: 0 }, { t: seconds + 4, at: to, yaw: 0 }] },
      };
      const wake = { id: `duckWake${k + 1}`, build: 'wake', contact: false, castShadow: false, position: '0 0 0', params: { of: duck.id, level: WATER + 0.004, every: 0.5, life: 2.4, from: 0.15 * size, to: 0.7 * size } };
      if (k === 0) Object.assign(duck, { sound: 'duck.mp3' }, { perform: { ...duck.perform, calls: 2.5 } });
      objects.push(duck, wake);
      shown.push(duck, wake);
    });
  }

  // Merrily: a splash off each blade as it goes in, every stroke, and fish leaping beside the boat.
  if (s.splashes) {
    const period = 1 / RATE;
    const first = ((1 - (theOars.params.phase % 1)) % 1) * period;
    for (const side of [-1, 1]) {
      const splash = {
        id: `oarSplash${side < 0 ? 'L' : 'R'}`, build: 'splash', aboard: true, contact: false, castShadow: false,
        position: at(side * 1.8, WATER, -2.2),
        params: { during: `${first.toFixed(2)} ${first.toFixed(2)}`, loop: `${first.toFixed(2)} ${(first + period).toFixed(2)}`, drops: 26, size: 0.03, high: 0.45, wide: 0.45, rings: 2, across: 1.1, seed: side < 0 ? 3 : 5 },
      };
      objects.push(splash);
      shown.push(splash);
    }
  }
  if (s.fish) {
    // Each fish leaps out ahead of the boat and comes down as the child goes by.
    [[1.6, -2.3, 1.2], [3.2, 2.6, 1.4], [5.2, -2.9, 1.0], [7.0, 2.2, 1.3]].forEach(([t, x, high], k) => {
      const where = startZ - PACE * t - 2.4;
      const up = [x, WATER - 0.2, where - 0.5];
      const top = [x, WATER + high, where];
      const down = [x, WATER - 0.2, where + 0.5];
      const fish = {
        id: `fish${k + 1}`, model: 'fish', contact: false, castShadow: true, position: at(...up), scale: '2.4 2.4 2.4',
        perform: {
          path: [
            { t: 0, at: up, yaw: 0, pitch: -50, stop: true },
            { t: t - 0.45, at: up, yaw: 0, pitch: -50 },
            { t: t, at: top, yaw: 0, pitch: 0 },
            { t: t + 0.45, at: down, yaw: 0, pitch: 55 },
            { t: t + 0.5, at: [x, WATER - 0.4, where + 0.55], yaw: 0, pitch: 60, stop: true },
          ],
        },
      };
      const splashes = [t - 0.4, t + 0.45].map((when, j) => ({
        id: `fishSplash${k + 1}${j ? 'b' : 'a'}`, build: 'splash', contact: false, castShadow: false,
        position: at(x, WATER, where + (j ? 0.5 : -0.5)),
        params: { during: `${when.toFixed(2)} ${when.toFixed(2)}`, drops: 22, size: 0.03, high: 0.5, wide: 0.4, rings: 3, across: 1.4, seed: 7 + k * 2 + j },
      }));
      objects.push(fish, ...splashes);
      shown.push(fish, ...splashes);
    });
  }
  steps[i].show = ids(shown);
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  ride: { pace: PACE, ease: 2.5, bob: 0.012, bobHz: 0.25 },
  notes:
    'The rhyme "Row, Row, Row Your Boat", a line a step, sitting in a little rowing boat that goes down a village stream: the land slides past (a ride, travel.js). ' +
    'The oars row by themselves (drawn, app/src/builders/rhymeplay.js); ducks paddle past (STREAM); splashes fly off the oars and fish leap beside the boat (MERRILY); ' +
    'the light turns soft and golden (DREAM); then the whole rhyme together, and the boat comes to rest. ' +
    'Each line: key word in solid letters, the line on a caption card, the word in Hindi, all riding in the boat. The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia. ' +
    'Words, layout and the place come from tools/build/rhymerowboat.js (the rhyme pattern is in tools/lib/rhyme.js): change them there, and run it again after content:timing so the boat\'s stands follow the step lengths.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(STAGE_FILE, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, STAGE_FILE)}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps, ${gone.toFixed(1)} m down the stream`);
