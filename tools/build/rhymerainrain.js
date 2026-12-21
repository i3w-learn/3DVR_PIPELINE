#!/usr/bin/env node
/**
 * Lay out the rhyme "Rain Rain Go Away" in the red-earth yard of a Konkan
 * village house in the monsoon.
 *
 *   node tools/build/rhymerainrain.js     writes app/stages/konkanghar.json
 *                                         and app/lessons/eng-nur-rhyme-rainrain.json
 *
 * The rhyme pattern is the one tools/build/rhymetwinkle.js began (rules in
 * tools/lib/rhyme.js): a greeting under the title; one line of the rhyme per
 * step, its key word in solid letters, the line on a caption card, the word in
 * Hindi on a small card, and the scene acting the line as it is said; then the
 * whole rhyme together.
 *
 * Here: the child stands in the yard of a village house: red laterite earth,
 * a lime-washed house with a deep tiled roof, coconut palms and banana plants,
 * red stone walls round the yard (app/stages/konkanghar.json). It is pouring:
 * the drops land and splash on the red earth and the puddles fill
 * (rainfall.js). Little Johnny is at the window (johnnylife, in
 * app/src/builders/rainhouse.js): he waves, looks up at the rain, rests his
 * chin in his hands ("come again another day"), holds up his ball ("wants to
 * play"), and shoos the rain off ("rain, rain, go away!"), and on that line
 * the rain goes: the grey lifts and the sun comes out. Then he runs out of the
 * door with his ball and jumps into the puddle, splash, under a rainbow.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, so adding or moving a step
 * means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-rhyme-rainrain';
const STAGE = 'konkanghar';

const LINE = {
  one: 'Rain, rain, go away,',
  two: 'Come again another day.',
  three: 'Little Johnny wants to play.',
  four: 'Rain, rain, go away!',
};

/**
 * The house's front wall: its middle at the foot (rainhouse.js has its sizes). As near as the yard lets it stand:
 * Johnny is at its window for five of the eight steps, and at 4.6 m off he was a speck in it. Nearer than this and
 * the eave would be over the puddle he jumps into.
 */
const HOUSE = { x: 0, z: -4.0 };
/** Where Johnny ends up in the yard, and the puddle he jumps into. */
const YARD = { x: 0.7, z: -2.75 };
const PUDDLE = { x: 0.1, z: -2.35 };
/** Seconds into the sun step at which his feet land in the puddle. */
const LANDS = 5.7;

/**
 * Where the words hang: in front of the eave. The key word stands over the ridge, against the sky (on the red tiles it could not be read);
 * the two cards sit on the roof below it, so the wall, the window and Johnny are never behind them.
 */
const ROW = { word: { y: 2.8, z: -2.7 }, caption: { y: 2.48, z: -2.65 }, hindi: { y: 2.1, z: -2.6 } };
/** The words came 0.6 m nearer with the house, so they are made that much smaller: they look the size they were. */
const SIZE = { word: 0.38, widest: 2.8, caption: 0.185, hindi: 0.3 };

const STEPS = [
  {
    key: 'Hello', title: true, rain: true,
    say: {
      en: 'Hello kids! Let\'s say a rhyme: Rain Rain Go Away.',
      hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Rain Rain Go Away.',
    },
  },
  {
    key: 'Rain', word: 'RAIN', hindi: 'बारिश', ink: '#1557d6', side: '#0b2f7a', line: LINE.one, rain: true,
    say: rhymeSay(LINE.one, 'बारिश, बारिश, चली जाओ,'),
  },
  {
    key: 'Day', word: 'ANOTHER DAY', hindi: 'किसी और दिन', ink: '#7b2fbe', side: '#451a6e', line: LINE.two, rain: true,
    say: rhymeSay(LINE.two, 'किसी और दिन फिर आना।'),
  },
  {
    key: 'Play', word: 'PLAY', hindi: 'खेलना', ink: '#cf1414', side: '#7a0c0c', line: LINE.three, rain: true,
    say: rhymeSay(LINE.three, 'छोटा जॉनी खेलना चाहता है।'),
  },
  {
    // The last line, and the rain goes as it is said: the grey lifts and the sun comes.
    key: 'GoAway', word: 'GO AWAY', hindi: 'चली जाओ', ink: '#00838a', side: '#004f53', line: LINE.four, clearing: true,
    say: rhymeSay(LINE.four, 'बारिश, बारिश, चली जाओ!'),
  },
  {
    key: 'Sun', word: 'SUN', hindi: 'धूप', ink: '#e25a00', side: '#8a3600', sunny: true, splash: true,
    caption: 'Johnny runs out to play!',
    say: {
      en: 'The rain has gone and the sun is out! Now Johnny runs out to play.',
      hi: 'बारिश चली गई, धूप निकल आई! अब जॉनी बाहर खेलने दौड़ता है।',
    },
  },
  {
    key: 'Together', together: true, sunny: true,
    say: {
      en: `Now let's say it all together! ${LINE.one} ${LINE.two.replace(/^Come/, 'come')} ${LINE.three} ${LINE.four}`,
      hi: `अब सब मिलकर बोलो! ${LINE.one} ${LINE.two.replace(/^Come/, 'come')} ${LINE.three} ${LINE.four}`,
    },
  },
  {
    key: 'Bye', bye: true, sunny: true,
    say: { en: 'Well done, kids! Bye-bye, rain!', hi: 'शाबाश बच्चो! टाटा, बारिश!' },
  },
];

/* ------------------------------------------------------------------ place */

const wall = (x, z, length, turn, seed, height = 1.1) => ({
  build: 'drystone', contact: false, castShadow: true,
  position: at(x, 0, z), rotation: `0 ${turn} 0`,
  params: { length, height, thick: 0.5, color: '#94503a', seed },
});

const stage = {
  id: STAGE,
  _comment:
    'The yard of a village house on the Konkan coast in the monsoon, for the rhyme "Rain Rain Go Away": red laterite earth underfoot, the lime-washed house ahead with its band of red oxide, ' +
    'a wide low window (where little Johnny stands, seen from the waist up) and an open door under a deep roof of clay tiles (rainhouse.js), coconut palms and banana plants round it, low walls of red laterite stone closing the yard, ' +
    'and neighbours\' houses beyond. No grass and no green lawn (Manas, 16 December 2026): red earth and stone. The rain, the grey sky, the puddles, the sun and the rainbow are the lesson\'s. ' +
    'WRITTEN BY tools/build/rhymerainrain.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, turn: -30, _comment: 'Dimmed so the sun, not the sky, lights the yard once the rain has gone: that is what makes a shadow dark.' },
  ground: { color: 'earth_color.jpg', normal: 'earth_normal.jpg', rough: 'earth_rough.jpg', ao: 'earth_ao.jpg', repeat: 40 },
  sun: { position: '-11 12 7', color: '#fff1dc', intensity: 2.35, _comment: 'Low and to the child\'s left, a little behind: the palms and the boy throw their shadows to the right and away across the red earth.' },
  light: { sky: '#e3ebf2', ground: '#b07a5e', intensity: 0.27 },
  fog: { color: '#d9e1e8', near: 50, far: 200 },
  shadows: true,
  shadow: { extent: 14, mapSize: 3072, centre: '0 0 -3.5', contactLift: 0.02 },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    { build: 'path', contact: false, castShadow: false, position: '0 0 -3', _comment: 'The yard: red laterite earth, beaten hard.', params: { length: 50, width: 40, kerb: 0, surface: 'earth', tint: '#b8684a', repeat: 24 } },
    { build: 'path', contact: false, castShadow: false, position: at(2.2, 0.004, HOUSE.z + 1.15), _comment: 'A path of flat stones from the door into the yard.', params: { length: 2.3, width: 1.1, kerb: 0, surface: 'plaster', tint: '#9d8f7c', repeat: 3 } },
    { build: 'rainhouse', contact: false, castShadow: true, position: at(HOUSE.x, 0, HOUSE.z) },

    // Red laterite walls round the yard, with a gap behind the child for the gate.
    wall(-4.3, 4.2, 6, 0, 21),
    wall(4.3, 4.2, 6, 0, 23),
    wall(-7.3, -0.6, 9.6, 90, 25),
    wall(7.3, -0.6, 9.6, 90, 27),
    { model: 'realwoodgate', position: '0 0 4.2', rotation: '0 0 0', scale: '0.85 0.85 0.85' },

    // Coconut palms and banana plants round the house and the yard.
    { model: 'realpalmtree', position: '-7.6 0 -6.0', rotation: '0 30 0', scale: '1 1 1' },
    { model: 'realpalmtree', position: '7.4 0 -6.8', rotation: '0 140 0', scale: '1.1 1.1 1.1' },
    { model: 'realpalmtree', position: '9 0 1', rotation: '0 80 0', scale: '1.05 1.05 1.05' },
    { model: 'realbananaplant', position: '-5.6 0 -5.8', rotation: '0 10 0', scale: '1 1 1' },
    { model: 'realbananaplant', position: '5.7 0 -4.2', rotation: '0 200 0', scale: '0.9 0.9 0.9' },

    // A bucket under the eave.
    { model: 'realbucket', position: at(3.4, 0, HOUSE.z + 0.7), rotation: '0 0 0', scale: '1 1 1' },

    // The neighbours' houses, beyond the walls.
    { model: 'realverandahouse', position: '-12 0 -4', rotation: '0 70 0', scale: '1 1 1' },
    { model: 'realverandahouse', position: '12.5 0 -2', rotation: '0 -75 0', scale: '1 1 1' },
    { model: 'realverandahouse', position: '-6 0 11', rotation: '0 165 0', scale: '1 1 1' },
    { model: 'realverandahouse', position: '7 0 11.5', rotation: '0 195 0', scale: '1 1 1' },
    { model: 'realpalmtree', position: '3 0 -14', rotation: '0 60 0', scale: '1.2 1.2 1.2' },

    // Little Johnny.
    {
      build: 'johnnylife', contact: false, position: '0 0 0',
      params: {
        acts: 'hello rainy someday wantsplay goaway sunout together bye',
        house: `${HOUSE.x} ${HOUSE.z}`,
        yard: `${YARD.x} ${YARD.z}`,
        puddle: `${PUDDLE.x} ${PUDDLE.z}`,
        lands: LANDS,
      },
    },
  ],
};

/* ----------------------------------------------------------------- lesson */

const BUDGET = {
  distinctProps: 9,
  triangles: 150000,
  why:
    'The checker counts every step\'s things at once and every caster twice: about 143,000. Measured in the browser (renderer.info, shadow pass included): 96,000 to 129,000 a step. A village yard is made of many things: the house drawn in code, red stone walls drawn in code, four coconut palms, two banana plants, four neighbours\' houses and a bucket. ' +
    'Johnny is a boy of about 6,000 triangles; the rain, the clouds, the puddles, the sun and the rainbow are drawn in code.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

// The weather.
const greySky = { id: 'greySky', build: 'overcast', contact: false, castShadow: false, params: {}, position: '0 0 0' };
const rainCloud = { id: 'rainCloud', build: 'stormcloud', contact: false, castShadow: false, params: { width: 90, depth: 18, height: 8, puffs: 140, size: 13, drift: 1.5, seed: 9 }, position: '0 16 -26' };
const rainFall = {
  id: 'rainFall', build: 'rainfall', contact: false, castShadow: false,
  params: {
    width: 30, depth: 26, height: 13, drops: 560, near: 360, reach: 9, seed: 7, after: 0.3, gather: 1.2, fills: 6, drains: 0, dries: 8,
    // The house's roof keeps the rain off the room; drops break on its tiles.
    roofs: [`box ${HOUSE.x} 3.1 ${HOUSE.z - 1.3} 10.4 5.6`],
  },
  position: '0 0 -3',
};
const puddle = (id, x, z, radius, turn, rainfed) => ({
  id, build: 'waterbody', contact: false, castShadow: false,
  params: { shape: 'pond', radius, ...(rainfed ? { rainfed: Math.round(radius * 110) / 100 } : {}), stretch: 1.5, mud: '#6a3b2c', color: '#5a4038', trees: 0 },
  position: at(x, 0, z), rotation: `0 ${turn} 0`,
});
const wetPuddles = [puddle('puddle1', PUDDLE.x, PUDDLE.z, 0.85, 10, true), puddle('puddle2', -2.7, -1.6, 0.6, -25, true), puddle('puddle3', 3.3, -1.2, 0.5, 40, true)];
const keptPuddles = [puddle('puddleKept1', PUDDLE.x, PUDDLE.z, 0.85, 10, false), puddle('puddleKept2', -2.7, -1.6, 0.6, -25, false), puddle('puddleKept3', 3.3, -1.2, 0.5, 40, false)];
const sunDisc = { id: 'sunDisc', build: 'sunglow', contact: false, castShadow: false, params: { radius: 4.2 }, position: '-40 30 -50' };
const bow = { id: 'bow', build: 'rainbowband', contact: false, castShadow: false, params: { band: -1, radius: 44, width: 1.7, opacity: 0.92, sweep: 2.4 }, position: '0 11 -58', _comment: 'Lifted, so the arch stands clear over the roof and the key word is read inside it, on the sky; its feet are behind the roof and the palms.' };
const splash = {
  id: 'johnnySplash', build: 'splash', contact: false, castShadow: false,
  params: { during: `${LANDS} ${LANDS}`, drops: 70, size: 0.045, high: 0.6, wide: 0.7, rings: 5, across: 1.5, seed: 4 },
  position: at(PUDDLE.x, 0.075, PUDDLE.z),
};
objects.push(greySky, rainCloud, rainFall, ...wetPuddles, ...keptPuddles, sunDisc, bow, splash);
const raining = [greySky, rainCloud, rainFall, ...wetPuddles];
const after = [sunDisc, bow, ...keptPuddles];

const title = [
  ...keyWord(font, 'wordTitle', 'RAIN RAIN', '#1557d6', { y: ROW.word.y, z: ROW.word.z, most: SIZE.word, widest: SIZE.widest, side: '#0b2f7a' }),
  caption('captionTitle', 'Rain Rain Go Away', 0, ROW.caption.y, ROW.caption.z, SIZE.caption + 0.015),
  hindiCard('hindiTitle', 'बारिश, बारिश, जाओ', 0, ROW.hindi.y, ROW.hindi.z, SIZE.hindi),
];
objects.push(...title);

const verse = [LINE.one, LINE.two, LINE.three, LINE.four].map((text, i) =>
  caption(`captionVerse${i + 1}`, text, 0, 2.98 - i * 0.3, ROW.caption.z, SIZE.caption));
objects.push(...verse);

const bye = [
  ...keyWord(font, 'wordBye', 'BYE BYE', '#1557d6', { y: ROW.word.y, z: ROW.word.z, most: SIZE.word - 0.03, widest: 2.1, side: '#0b2f7a' }),
  hindiCard('hindiBye', 'टाटा', 0, ROW.caption.y - 0.08, ROW.caption.z, SIZE.hindi),
];
objects.push(...bye);

for (const s of STEPS) {
  const shown = [];
  if (s.rain) shown.push(...raining);
  // The line that sends the rain away: only the puddles are left from the rain, and the sun comes back.
  if (s.clearing) shown.push(...wetPuddles, sunDisc);
  if (s.sunny) shown.push(...after);
  if (s.splash) shown.push(splash);

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.bye) shown.push(...bye);

  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { y: ROW.word.y, z: ROW.word.z, side: s.side, most: SIZE.word, widest: SIZE.widest - 0.05 }),
      caption(`caption${s.key}`, s.caption ?? s.line, 0, ROW.caption.y, ROW.caption.z, SIZE.caption),
      hindiCard(`hindi${s.key}`, s.hindi, 0, ROW.hindi.y, ROW.hindi.z, SIZE.hindi),
    ];
    objects.push(...named);
    shown.push(...named);
  }

  step(s.say, rhymeLength(s.say.en, s.together ? 2500 : s.key === 'Sun' ? 1500 : 1200), { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Rain Rain Go Away", a line a step, in the red-earth yard of a Konkan village house in the monsoon. It pours: drops land and splash, the earth darkens, the puddles fill. ' +
    'Little Johnny is at the window: he waves, looks up at the rain (RAIN), rests his chin in his hands (ANOTHER DAY), holds up his ball (PLAY), and shoos the rain away (GO AWAY), and on that line the rain goes and the sun comes out. ' +
    'Then he runs out of the door with his ball and jumps into the puddle, splash, under a rainbow (SUN); then the whole rhyme together, and bye-bye. Each line: key word in solid letters, the line on a caption card, the word in Hindi. ' +
    'The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia. ' +
    'Words and layout come from tools/build/rhymerainrain.js (the rhyme pattern is described there and in tools/lib/rhyme.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};

const stageFile = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);
await fs.writeFile(stageFile, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile)}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
