#!/usr/bin/env node
/**
 * Lay out the Hindi lesson on the two nose marks, अनुस्वार (ं) and
 * चंद्रबिंदु (ँ), in a desert village at evening, and write its place.
 *
 *   node tools/build/anusvar.js
 *     writes app/stages/retiligaon.json and app/lessons/hin-ukg-anusvar-chandrabindu.json
 *
 * Shown the way the matras lesson shows Hindi (tools/build/matra.js): the
 * solid 3D letters have no Hindi signs, so anything with a mark on it is a
 * card the browser draws (`glyph`), which joins a mark to its letter
 * correctly. The mark alone stands on its own card, in its colour, on the
 * dotted ring a primer prints it on; the word with the mark is a big card
 * beside it in the same colour; the English name is in solid letters above.
 *
 *   Hello                     the title
 *   ं  "this is the anusvar"   the dot alone, big
 *   अंगूर पतंग बंदर शंख पंखा     each: the mark, the word, the thing doing
 *                             something (the kite climbs, the monkey hops
 *                             along the wall, the fan waves)
 *   ँ  "this is the chandrabindu"
 *   चाँद ऊँट साँप बाँसुरी माँ    each: the moon comes out over a dusk sky, the
 *                             camel walks in, the snake slides over the sand
 *   together                  both marks and three words of each
 *   bye
 *
 * Said in Hindi; English, Marathi and Odia say the Hindi word and what it
 * means. Marathi and Odia come from raw/translations/, keyed by the English.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { keyWord, rhymeLength } from '../lib/rhyme.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-ukg-anusvar-chandrabindu';
const STAGE = 'retiligaon';

/** The two marks: their colour, the sign, and how the voice names them. */
const MARK = {
  dot: { sign: 'ं', on: 'अं', ink: '#cf1414', side: '#7a0b0b', solid: 'DOT', name: 'अनुस्वार' },
  moon: { sign: 'ँ', on: 'अँ', ink: '#1557d6', side: '#0b2f7a', solid: 'MOON DOT', name: 'चंद्रबिंदु' },
};

/** Where the words hang: the mark on the left, the word right of it, the English above. */
const ROW = { z: -5.6, sign: { x: -2.2 }, word: { x: 0.55 }, feet: 1.95, card: 1.05, solid: { y: 3.35 } };

/** The middle of the sand in front of the child, where a thing does its part. */
const FRONT = { x: 0.3, z: -3.3 };

const WORDS = [
  {
    mark: 'dot', key: 'Angoor', hi: 'अंगूर', roman: 'Angoor', english: 'grapes', solid: 'GRAPES',
    // A bowl of grapes drops onto the low wooden chowki in front.
    thing: [
      { id: 'chowkiAngoor', model: 'realchowki', position: at(FRONT.x, 0, FRONT.z), rotation: '0 10 0', scale: '1.2 1.2 1.2' },
      { id: 'angoor', model: 'realgrapes', position: at(FRONT.x, 0.54, FRONT.z), scale: '5.5 5.5 5.5', contact: false, arrive: { how: 'fall', from: 2.5 } },
    ],
  },
  {
    mark: 'dot', key: 'Patang', hi: 'पतंग', roman: 'Patang', english: 'a kite', solid: 'KITE',
    // The kite lifts off the sand and climbs away to the right, swaying on the wind.
    thing: [{
      id: 'patang', model: 'realpatang', position: at(FRONT.x - 0.6, 0.3, FRONT.z), scale: '1.8 1.8 1.8', contact: false,
      perform: {
        path: [
          { t: 0, at: [FRONT.x - 0.6, 0.3, FRONT.z], roll: 0, stop: true },
          { t: 0.8, at: [FRONT.x - 0.6, 0.3, FRONT.z], roll: 0, stop: true },
          { t: 2.5, at: [0.9, 1.9, -4.4], yaw: 0, roll: 14 },
          { t: 4, at: [2.3, 3.0, -5.5], yaw: 0, roll: -12 },
          { t: 5.5, at: [3.4, 3.9, -6.6], yaw: 0, roll: 12 },
          { t: 7, at: [4.2, 4.5, -7.4], yaw: 0, roll: -10 },
          { t: 8.5, at: [4.6, 4.7, -7.8], yaw: 0, roll: 10 },
          { t: 10, at: [4.4, 4.9, -8], yaw: 0, roll: -10 },
          { t: 11.5, at: [4.7, 4.7, -7.9], yaw: 0, roll: 10 },
        ],
        loop: [7, 11.5],
      },
    }],
  },
  {
    mark: 'dot', key: 'Bandar', hi: 'बंदर', roman: 'Bandar', english: 'a monkey', solid: 'MONKEY',
    // The monkey hops across the sand from left to right, and stops to look at the child.
    thing: [{
      id: 'bandar', model: 'realmonkey', position: '-3.2 0 -3.6', scale: '1.6 1.6 1.6', contact: false,
      perform: {
        path: [
          { t: 0, at: [-3.2, 0, -3.6], yaw: 90, stop: true },
          { t: 0.6, at: [-3.2, 0, -3.6], yaw: 90, arc: 0.5 },
          { t: 1.4, at: [-2.0, 0, -3.6], yaw: 90, arc: 0.5 },
          { t: 2.2, at: [-0.8, 0, -3.6], yaw: 90, arc: 0.5 },
          { t: 3.0, at: [0.4, 0, -3.6], yaw: 90, arc: 0.5 },
          { t: 3.8, at: [1.6, 0, -3.6], yaw: 90, stop: true },
          { t: 4.6, at: [1.6, 0, -3.6], yaw: 20, stop: true },
          { t: 5.6, at: [1.6, 0, -3.6], yaw: 20, arc: 0.35, stop: true },
          { t: 6.2, at: [1.6, 0, -3.6], yaw: 20, stop: true },
        ],
      },
    }],
  },
  {
    mark: 'dot', key: 'Shankh', hi: 'शंख', roman: 'Shankh', english: 'a conch shell', solid: 'CONCH',
    // A big conch shell rises up over the chowki and turns slowly to show its spiral.
    thing: [
      { id: 'chowkiShankh', model: 'realchowki', position: at(FRONT.x, 0, FRONT.z), rotation: '0 10 0', scale: '1.2 1.2 1.2' },
      {
        id: 'shankh', model: 'realshell', position: at(FRONT.x, 0.75, FRONT.z), scale: '5 5 5', contact: false,
        perform: {
          path: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ t: i * 1.2, at: [FRONT.x, 0.75 + (i % 2 ? 0.06 : 0), FRONT.z], yaw: i * 40, pitch: -15, stop: true })),
        },
      },
    ],
  },
  {
    mark: 'dot', key: 'Pankha', hi: 'पंखा', roman: 'Pankha', english: 'a fan', solid: 'FAN',
    // A hand fan waves to and fro in the air, in the middle in front of the child, low enough to be seen against the sand and not the wall.
    thing: [{
      id: 'pankha', model: 'realhandfan', position: at(FRONT.x, 0.5, -2.7), scale: '3.4 3.4 3.4', contact: false,
      perform: {
        path: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((i) => ({ t: i * 0.55, at: [FRONT.x, 0.5, -2.7], yaw: i % 2 ? 28 : -28, roll: i % 2 ? 6 : -6, stop: true })),
      },
    }],
  },
  {
    mark: 'moon', key: 'Chaand', hi: 'चाँद', roman: 'Chaand', english: 'the moon', solid: 'MOON',
    // Evening falls: the sky goes dusk-blue, the stars come out and the moon rises over the dunes ahead.
    night: true,
    thing: [],
  },
  {
    mark: 'moon', key: 'Oont', hi: 'ऊँट', roman: 'Oont', english: 'a camel', solid: 'CAMEL',
    // The camel walks in from the left across the sand and stops in front of the child.
    thing: [{
      id: 'oont', model: 'realcamel', position: '-9 0 -5.2', scale: '1.05 1.05 1.05', contact: false,
      perform: {
        moves: { walk: { clip: 'Armature|WalkCycle', speed: 1 }, stand: { clip: 'Armature|Idle_01', speed: 1 } },
        play: [{ t: 0, move: 'walk', fade: 0.3 }, { t: 5.6, move: 'stand', fade: 0.6 }],
        path: [
          { t: 0, at: [-9, 0, -5.2], yaw: 90 },
          { t: 5.8, at: [0.6, 0, -5.2], yaw: 90, stop: true },
          { t: 7.5, at: [0.6, 0, -5.2], yaw: 60, stop: true },
        ],
      },
    }],
  },
  {
    mark: 'moon', key: 'Saanp', hi: 'साँप', roman: 'Saanp', english: 'a snake', solid: 'SNAKE',
    // The snake slides over the sand from left to right, its body swinging side to side.
    thing: [{
      id: 'saanp', model: 'realgreensnake', position: '-2.6 0 -3.2', scale: '3 3 3', contact: false,
      perform: {
        path: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => ({ t: i * 0.6, at: [-2.6 + Math.min(i, 9) * 0.4, 0.01, -3.2 + (i % 2 ? 0.12 : -0.12)], yaw: 90 + (i % 2 ? 22 : -22), ...(i >= 9 ? { stop: true } : {}) })),
      },
    }],
  },
  {
    mark: 'moon', key: 'Baansuri', hi: 'बाँसुरी', roman: 'Baansuri', english: 'a flute', solid: 'FLUTE',
    // A bamboo flute floats up and turns gently in the air.
    thing: [{
      // Low, big and tilted: at eye height it was a thin line lost against the wall.
      id: 'baansuri', model: 'realbansuri', position: at(FRONT.x, 0.62, -2.3), scale: '3.2 3.2 3.2', contact: false,
      perform: {
        path: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ t: i * 1.1, at: [FRONT.x, 0.62 + (i % 2 ? 0.08 : 0), -2.3], yaw: i % 2 ? 12 : -12, roll: i % 2 ? 26 : 16, stop: true })),
      },
      arrive: { how: 'pop' },
    }],
  },
  {
    mark: 'moon', key: 'Maa', hi: 'माँ', roman: 'Maa', english: 'mother', solid: 'MOTHER',
    // A mother in a saree stands in front of her house and moves, with her little girl beside her.
    thing: [
      { id: 'maa', model: 'realwoman', position: '0.7 0 -3.7', rotation: '0 -15 0', scale: '1.05 1.05 1.05', clip: 'mixamo.com', clipSpeed: 0.8, arrive: 'pop' },
      { id: 'beti', model: 'realgirl', position: '-0.3 0 -3.5', rotation: '0 15 0', scale: '1 1 1', arrive: 'pop' },
    ],
  },
];

const SAY = {
  hello: {
    hi: 'नमस्ते बच्चो! आज हम दो निशान सीखेंगे — अनुस्वार और चंद्रबिंदु।',
    en: 'Hello kids! Today we learn two marks in Hindi: the anusvar and the chandrabindu.',
  },
  dot: {
    hi: 'यह अनुस्वार है — अक्षर के ऊपर एक बिंदी। इसे नाक से बोलते हैं।',
    en: 'This is the anusvar: a dot on top of a letter. We say it through the nose.',
  },
  moon: {
    hi: 'यह चंद्रबिंदु है — आधा चाँद और उसमें एक बिंदी। यह भी नाक से बोलते हैं।',
    en: 'This is the chandrabindu: a half moon with a dot in it. We say this through the nose too.',
  },
  word: (w) => (w.mark === 'dot'
    ? { hi: `${w.hi}। देखो, ऊपर बिंदी है — ${w.hi}!`, en: `${w.roman} means ${w.english}. See the dot on top: ${w.roman}!` }
    : { hi: `${w.hi}। देखो, ऊपर चंद्रबिंदु है — ${w.hi}!`, en: `${w.roman} means ${w.english}. See the moon dot on top: ${w.roman}!` }),
  together: {
    hi: 'बिंदी वाले शब्द: अंगूर, पतंग, बंदर। चंद्रबिंदु वाले शब्द: चाँद, ऊँट, साँप।',
    en: 'Words with the dot: angoor, patang, bandar. Words with the moon dot: chaand, oont, saanp.',
  },
  bye: {
    hi: 'शाबाश बच्चो! अब तुम बिंदी और चंद्रबिंदु पहचानते हो।',
    en: 'Well done, kids! Now you know the dot and the moon dot.',
  },
};

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'A village in the Thar desert (रेतीला गाँव) late in the afternoon, for the Hindi lesson on अनुस्वार and चंद्रबिंदु. The child stands on open sand; a low mud wall runs across in front, ' +
    'mud and thatch houses stand behind it, a neem and prickly pears to the sides, and dunes all round to the horizon. No grass. The sun is low on the child\'s left and a little behind, ' +
    'so every thing throws a long dark shadow across the sand to the right. The words hang over the wall. WRITTEN BY tools/build/anusvar.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.6, turn: 0 },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40 },
  sun: { position: '-12 7.5 5', color: '#ffdcae', intensity: 2.5, _comment: 'Low, warm, from the child\'s left and a little behind: long dark shadows to the right.' },
  light: { sky: '#dfe6ee', ground: '#d9c3a0', intensity: 0.24 },
  fog: { color: '#eadfcc', near: 50, far: 200 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0 0 -4.5', contactLift: 0.03 },
  start: { position: '0 1.1 0', facing: 0 },
  props: [
    { build: 'dunes', position: '0 0 0', castShadow: false, contact: false, params: { radius: 130, inner: 16, height: 5, texture: 'sand', repeat: 46, tint: '#efc98a', segments: 120, seed: 11, matte: false } },
    // A mud wall behind the words, closing the yard, and the houses beyond it.
    { model: 'realmudwall', position: '-6.26 0 -9.5', rotation: '0 0 0', contact: false },
    { model: 'realmudwall', position: '0 0 -9.5', rotation: '0 0 0', contact: false },
    { model: 'realmudwall', position: '6.26 0 -9.5', rotation: '0 0 0', contact: false },
    { model: 'realmudhouse', position: '-7 0 -15', rotation: '0 15 0', contact: false },
    { model: 'realthatchhouse', position: '3.5 0 -15', rotation: '0 -10 0', contact: false },
    { model: 'realmudhouse', position: '12 0 -10', rotation: '0 -40 0', contact: false },
    // Sides and behind.
    // The neem stands by the wall on the left: its long shadow falls on the wall and behind it, not across the sand where the things are shown.
    { model: 'realneem', position: '-8.6 0 -8.4', rotation: '0 40 0', scale: '0.8 0.8 0.8', contact: false },
    { model: 'realpricklypear', position: '5.6 0 -2.6', contact: false },
    { model: 'realpricklypear', position: '-5.2 0 1.5', rotation: '0 70 0', contact: false },
    { model: 'realcharpai', position: '4.6 0 0.8', rotation: '0 80 0', contact: false },
    { model: 'realmatka', position: '3.4 0 -5.6', contact: false },
    { model: 'realmatka', position: '3.85 0 -5.3', scale: '0.8 0.8 0.8', contact: false },
    { model: 'realboulder', position: '-3.4 0 4.5', scale: '1.4 1.4 1.4', contact: false },
    { model: 'realmudhouse', position: '1 0 9', rotation: '0 180 0', contact: false },
  ],
};

const BUDGET = {
  distinctProps: 10,
  triangles: 340000,
  drawCalls: 140,
  why:
    'A desert village is a few mud houses, a thatch house, three lengths of mud wall, a neem, prickly pears, a cot, pots, a boulder and the dunes. Each word shows one thing (a camel of 26,000 triangles at most), ' +
    'but the checker adds every step\'s thing at once and doubles them for shadows; a step shows one.',
};

/* ---------------------------------------------------------- the lesson -- */

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);
const card = (id, char, ink, x, { height = ROW.card, feet = ROW.feet, width } = {}) => ({
  id, build: 'glyph', contact: false, castShadow: false,
  params: { char, height, ink, card: '#fff3b0', ...(width ? { width } : {}) },
  position: at(x, feet, ROW.z),
  arrive: 'pop',
});

// Hello: the English title in solid letters and the Hindi on a card.
const title = [
  ...keyWord(font, 'wordTitle', 'HINDI', '#e25a00', { x: 0, y: ROW.solid.y, z: ROW.z, side: '#7a3000', widest: 3 }),
  card('hindiTitle', 'अनुस्वार और चंद्रबिंदु', '#22303c', 0, { height: 0.8 }),
];
objects.push(...title);
step(SAY.hello, rhymeLength(SAY.hello.hi, 1000), { show: ids(title) });

/** The mark alone, big, with its English name in solid letters: "this is the anusvar". */
const markSigns = {};
for (const key of ['dot', 'moon']) {
  const m = MARK[key];
  // The mark on अ, the way a primer prints it (अं, अँ): alone, a mark has no letter to show it sits on top of.
  const big = card(`sign${key}Big`, m.on, m.ink, 0, { height: 1.9, feet: 1.6 });
  const name = keyWord(font, `word${key}`, m.solid, m.ink, { x: 0, y: ROW.solid.y + 0.2, z: ROW.z, side: m.side, widest: 3.2 });
  const small = card(`sign${key}`, m.on, m.ink, ROW.sign.x);
  const hindiName = card(`name${key}`, m.name, '#22303c', 0, { height: 0.5, feet: 1.0 });
  markSigns[key] = { big, name, small, hindiName };
  objects.push(big, ...name, small, hindiName);
}

let night = null;
for (const mark of ['dot', 'moon']) {
  const { big, name, hindiName } = markSigns[mark];
  step(SAY[mark], rhymeLength(SAY[mark].hi, 800), { show: [big.id, ...ids(name), hindiName.id] });

  for (const w of WORDS.filter((x) => x.mark === mark)) {
    const m = MARK[mark];
    const solid = keyWord(font, `word${w.key}`, w.solid, m.ink, { x: 0, y: ROW.solid.y, z: ROW.z, side: m.side, widest: 3.2 });
    const wordCard = card(`hindi${w.key}`, w.hi, m.ink, ROW.word.x);
    const things = w.thing.map((t) => {
      if (t.model && !library[t.model]) throw new Error(`${t.model} is not in the library`);
      return t;
    });
    objects.push(...solid, wordCard, ...things);
    const shown = [...ids(solid), markSigns[mark].small.id, wordCard.id, ...ids(things)];
    if (w.night) {
      night = { id: 'night', build: 'nightfall', contact: false, castShadow: false, position: '0 0 0', params: { moon: '26 17 -60', across: 12 } };
      objects.push(night);
      shown.push(night.id);
    }
    const say = SAY.word(w);
    step(say, rhymeLength(say.hi, 1500), { show: shown });
  }
}

// Together: both marks, side by side, with three words of each under them.
const together = [
  card('togetherDot', MARK.dot.on, MARK.dot.ink, -2.7, { feet: 2.3 }),
  card('togetherDotWords', 'अंगूर  पतंग  बंदर', MARK.dot.ink, -2.7, { height: 0.66, feet: 1.5 }),
  card('togetherMoon', MARK.moon.on, MARK.moon.ink, 2.7, { feet: 2.3 }),
  card('togetherMoonWords', 'चाँद  ऊँट  साँप', MARK.moon.ink, 2.7, { height: 0.66, feet: 1.5 }),
];
objects.push(...together);
step(SAY.together, rhymeLength(SAY.together.hi, 2500), { show: ids(together) });

// Bye: the title again, with both marks.
const byeSigns = [card('byeDot', MARK.dot.on, MARK.dot.ink, -1.1, { feet: 0.75, height: 0.9 }), card('byeMoon', MARK.moon.on, MARK.moon.ink, 1.1, { feet: 0.75, height: 0.9 })];
objects.push(...byeSigns);
step(SAY.bye, rhymeLength(SAY.bye.hi, 800), { show: [...ids(title), ...ids(byeSigns)] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  link: false,
  notes:
    'The Hindi nose marks, अनुस्वार (ं, the dot) and चंद्रबिंदु (ँ, the moon dot), in a desert village late in the afternoon. "Hello kids!" under the title; the dot alone, big, then five words with it, each with the thing ' +
    'doing its part: अंगूर (grapes drop onto a chowki), पतंग (a kite climbs away), बंदर (a monkey hops along the wall), शंख (a conch turns), पंखा (a hand fan waves). Then the moon dot alone and five words: ' +
    'चाँद (dusk falls and the moon rises), ऊँट (a camel walks in), साँप (a snake slides over the sand), बाँसुरी (a flute floats), माँ (a mother and her girl). Together; bye. ' +
    'The mark stands on its own card on the left, the word on a card beside it in the same colour, the English in solid letters above (the 3D letters have no Hindi signs). ' +
    'Words and layout come from tools/build/anusvar.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; app/stages/${STAGE}.json`);
