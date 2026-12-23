#!/usr/bin/env node
/**
 * Lay the "3D shapes" lesson out as a little play on one plain page.
 *
 *   node tools/build/solidshapes.js    writes app/stages/solidpage.json
 *                                      and app/lessons/math-ukg-3d-shapes.json
 *
 * For the sheet's UKG maths "3D shapes". One low stand close to the child, a
 * girl on it, and one solid at a time. Each step has three sentences and so
 * three beats: the solid alone, big and turning ("This is a cube."); the real
 * thing beside it, with a see-through copy of the solid gliding over to fit
 * round it ("A dice is a cube."); and what makes it that solid, shown on the
 * solid itself ("It has six square faces."). All of it is drawn and moved by
 * app/src/builders/solidplay.js; the places, sizes and the seconds of each
 * word in each language are in solidplay-plan.js. Only the names are hung here.
 *
 * It was a party hall, where the dice and the cube were a tenth of the picture
 * among windows, bunting and balloons, and nothing showed that one is the
 * other (that stage, app/stages/partyhall.json, is left as it was).
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (math-ukg-3d-shapes-s03.mp3): adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { KINDS, SOLIDS, SPOT } from '../../app/src/builders/solidplay-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-3d-shapes';
const STAGE = 'solidpage';
const PAGE = '#cfe5f5';

const stage = {
  id: STAGE,
  _comment:
    'The page the 3D shapes lesson is played on: one soft blue all round, overhead and underfoot, and nothing in it (app/src/builders/studio.js). ' +
    'The stand, the pale round of light, the girl and the solids are the lesson\'s own (app/src/builders/solidplay.js). ' +
    'WRITTEN BY tools/build/solidshapes.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42 },
  sun: {
    position: '-4.5 8 6.5', color: '#fff4e2', intensity: 1.35,
    _comment: 'To the child\'s left, in front and above: the top of a solid is brightest, its front is in the light and its right side in the shade, so its form is read at once.',
  },
  light: { sky: '#fffaf2', ground: '#dfe6ee', intensity: 0.42 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0 0.5 -2.4', contact: 0.3 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, strength: 0, floor: 0.1 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the words -- */

const font = await loadFont();
const tables = await loadTables();
const r3 = (v) => Number(v.toFixed(3));
/** Metres wide for each metre of height. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);

/** Several words side by side on one line, as solid letters have no space: [text, middle x], and their height. */
function row(text, most, widest, gap = 0.5) {
  const parts = text.split(' ');
  const per = parts.reduce((sum, p) => sum + wide(p), 0) + gap * (parts.length - 1);
  const height = Math.min(most, Math.floor((widest / per) * 1000) / 1000);
  let left = -(per * height) / 2;
  return { height, parts: parts.map((p) => { const w = wide(p) * height, mid = left + w / 2; left += w + gap * height; return [p, r3(mid)]; }) };
}

/** The one place a name hangs: over the middle of the stand, its Hindi written under it on the pale round. */
const NAME = { z: -2.8, letters: 0.25, foot: 2.36, card: 0.34, cardFoot: 2.005, widest: 2.2 };

/** A name that waits, then pops up when the voice says it. */
const popAt = (spot, t) => ({
  exact: true,
  path: [
    { t: 0, at: spot, size: 0.001 }, { t, at: spot, size: 0.001 },
    { t: t + 0.22, at: spot, size: 1.1 }, { t: t + 0.4, at: spot, size: 1, stop: true },
  ],
});
function named(key, text, hindi, color, comes) {
  const { height, parts } = row(text, NAME.letters, NAME.widest);
  const made = parts.map(([char, x], i) => {
    const spot = [x, NAME.foot, NAME.z];
    return {
      id: `word${key}${parts.length > 1 ? 'AB'[i] : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char, height, depth: r3(height * 0.14), drop: 0, color, float: false, shadow: false, spacing: SPACING },
      position: at(...spot), perform: popAt(spot, comes),
    };
  });
  // A word with marks over its line is set a little higher in its box than one without: hung lower, all clear the letters alike.
  const spot = [0, NAME.cardFoot - (/^[\u0915-\u0939]+$/.test(hindi) ? 0 : 0.05), NAME.z];
  made.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: NAME.card, ink: '#3a3350', bare: true }, position: at(...spot), perform: popAt(spot, comes + 0.1),
  });
  return made;
}

/** The things' own names, small, on the front of the stand under each thing. */
const FRONT = 1.78; // as in solidplay.js
const labels = KINDS.flatMap((kind) => {
  const { height, parts } = row(SOLIDS[kind].thing, 0.115, 1);
  const middle = SPOT.thing * FRONT / -SPOT.z;
  return parts.map(([text, x]) => `${kind},${text},${r3(middle + x)},${height}`);
}).join('; ');

/* ----------------------------------------------------------- the lesson -- */

const TITLE = '#e8541c';
const STEPS = [
  {
    key: 'Hello', word: '3D SHAPES', hindi: 'ठोस आकार', color: TITLE, comes: 1.9, length: 10000,
    say: { en: 'Hello kids! Today we will learn 3D shapes. We can hold them in our hands.', hi: 'नमस्ते बच्चो! आज हम ठोस आकार सीखेंगे। इन्हें हम हाथ में पकड़ सकते हैं।' },
  },
  {
    key: 'Cube', word: 'CUBE', hindi: 'घन', color: SOLIDS.cube.color, length: 10000,
    say: { en: 'This is a cube. A dice is a cube. It has six square faces.', hi: 'यह घन है। पासा एक घन है। इसके छह चौकोर मुख होते हैं।' },
  },
  {
    key: 'Cuboid', word: 'CUBOID', hindi: 'घनाभ', color: SOLIDS.cuboid.color, length: 10000,
    say: { en: 'This is a cuboid. A gift box is a cuboid. It is like a long box.', hi: 'यह घनाभ है। उपहार का डिब्बा एक घनाभ है। यह लंबे डिब्बे जैसा होता है।' },
  },
  {
    key: 'Sphere', word: 'SPHERE', hindi: 'गोला', color: SOLIDS.sphere.color, length: 10000,
    say: { en: 'This is a sphere. A ball is a sphere. It is round all over, so it can roll and bounce.', hi: 'यह गोला है। गेंद एक गोला है। यह चारों ओर से गोल है, इसलिए लुढ़कती और उछलती है।' },
  },
  {
    key: 'Cylinder', word: 'CYLINDER', hindi: 'बेलन', color: SOLIDS.cylinder.color, length: 11000,
    say: { en: 'This is a cylinder. A drum is a cylinder. It is round at the top and round at the bottom.', hi: 'यह बेलन है। ढोल एक बेलन है। यह ऊपर से गोल और नीचे से भी गोल है।' },
  },
  {
    key: 'Cone', word: 'CONE', hindi: 'शंकु', color: SOLIDS.cone.color, length: 10500,
    say: { en: 'This is a cone. A party hat is a cone. It is round at the bottom and has a point at the top.', hi: 'यह शंकु है। पार्टी टोपी एक शंकु है। यह नीचे से गोल और ऊपर से नुकीली होती है।' },
  },
  {
    key: 'Bye', word: '3D SHAPES', hindi: 'ठोस आकार', color: TITLE, comes: 0.1, length: 10500,
    say: { en: 'Cube, cuboid, sphere, cylinder and cone. These are 3D shapes!', hi: 'घन, घनाभ, गोला, बेलन और शंकु। ये हैं ठोस आकार!' },
  },
];

const objects = [{ id: 'play', build: 'solidplay', contact: false, params: { labels }, position: '0 0 0' }];
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) {
  const words = named(each.key, each.word, each.hindi, each.color, each.comes ?? 0.75);
  objects.push(...words);
  step(each.say, each.length, { show: ['play', ...words.map((w) => w.id)] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The five 3D shapes as a little play on one plain page (app/stages/solidpage.json): a low stand, a girl, and one solid at a time. ' +
    'Each solid floats in alone, big and turning; its real thing comes to stand beside it, just as big and the same way up (dice, gift box, ball, drum, party hat), and a see-through copy of the solid glides over and fits round it; ' +
    'then what makes it that solid is shown: the six faces of the cube light and count to six; a cube is pulled long into the cuboid and the lid of the gift lifts; the ball rolls and bounces three times; the round top and the round bottom of the cylinder light and the girl beats the drum; the base and the point of the cone light and the hat goes on her head. ' +
    'First the five float in and she takes the cube in her hands; last all five stand in a row over their things and each hops as it is named. ' +
    'Drawn by app/src/builders/solidplay.js, at the seconds of each language\'s own clip (solidplay-plan.js). Words and page come from tools/build/solidshapes.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
