#!/usr/bin/env node
/**
 * Lay out "Life cycle of a butterfly" on one big milkweed leaf, and write its
 * place.
 *
 *   node tools/build/butterflycycle.js
 *     writes app/stages/titlichakra.json and
 *            app/lessons/evs-ukg-butterfly-life-cycle.json
 *
 * One plain pale page; one milkweed stem close to the child, with a leaf as
 * wide as half the picture and a twig over it. On it one life is seen, a step
 * a line: the egg, the caterpillar that eats and grows, the green case, the
 * wings in it, the butterfly, and at the end the four of them round a wheel
 * of vine. All of that is drawn and played by `titlichakra`
 * (app/src/builders/titlichakra.js); this file lays the words over it.
 *
 * One word a step, always in the same place, high on the left where nothing
 * of the play stands: solid letters, and the Hindi under them.
 *
 * What is said, its recordings and how long each step is are the lesson's own:
 * they are read out of the lesson file as it stands and written back. (The
 * lesson used to be laid out in a plant nursery, app/stages/paudhnursery.json.
 * That place is still there, and is no longer written by any tool.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, SPACING } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-butterfly-life-cycle';
const STAGE = 'titlichakra';

/** The child's eyes over the ground, and how far off the plant is. */
const EYE = 1.25, FAR = 2.6;
/** The teacher's picture is 1280 dots by 720, and a thing a metre big a metre away is 437 dots. */
const VIEW = { cx: 640, cy: 360, f: 437 };
const PAGE = '#d3e9f7';

const LIFE = ['LIFE CYCLE', 'जीवन चक्र'], EGG = ['EGG', 'अंडा'], CAT = ['CATERPILLAR', 'इल्ली'], PUPA = ['PUPA', 'प्यूपा'], FLY = ['BUTTERFLY', 'तितली'];
/** The word of each step, the second it comes in at, and how the step's English begins (to be sure the two still agree). */
const STEPS = [
  { word: LIFE, at: 0.6, says: 'Hello kids!' },
  { word: EGG, at: 2.1, says: 'A butterfly lays' },
  { word: CAT, at: 2.4, says: 'Look! The egg' },
  { word: CAT, says: 'The caterpillar is very' },
  { word: CAT, says: 'It eats so much' },
  { word: PUPA, at: 3.4, says: 'Now the caterpillar' },
  { word: PUPA, says: 'Inside the pupa' },
  { word: FLY, at: 1.8, says: 'The pupa opens' },
  { word: FLY, says: 'The butterfly dries' },
  { word: LIFE, says: 'Egg, caterpillar' },
  { word: FLY, at: 0.6, says: 'Well done' },
];

/** Where the word is, in dots: its middle, the foot of its letters, the foot of the Hindi; and in metres its tallest, widest, and the Hindi's height. */
const WORD = { x: 292, foot: 132, hindi: 208, most: 0.33, widest: 2.35, card: 0.36 };
const INK = '#7a3fc4', SIDE = '#4d2390', DARK = '#35204f';

const font = await loadFont();
const round = (n) => Math.round(n * 1000) / 1000;
/** A place of the picture as a place in the land, as far off as the plant. */
const spot = (x, y, far = FAR) => [round(((x - VIEW.cx) * far) / VIEW.f), round(EYE - ((y - VIEW.cy) * far) / VIEW.f), round(-far)];
/** It is not there, then it pops up at second `when`, a little past its size and back. */
const pops = (place, when) => ({
  exact: true,
  path: [
    { t: 0, at: place, size: 0.001 }, { t: when, at: place, size: 0.001 },
    { t: when + 0.22, at: place, size: 1.1 }, { t: when + 0.4, at: place, size: 1, stop: true },
  ],
});

const objects = [];
/** The word of step `n`. A word that was there on the step before is already there. */
function named(n, { word: [word, hindi], at: when }) {
  // The letters have no space among them: a name of two words is two sets of letters on one line.
  const texts = word.split(' '), GAP = 0.42;
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const height = Math.min(WORD.most, Math.floor((WORD.widest / (texts.reduce((sum, text) => sum + wide(text), 0) + GAP * (texts.length - 1))) * 100) / 100);
  const [midX, footY, z] = spot(WORD.x, WORD.foot), under = spot(WORD.x, WORD.hindi);
  let left = midX - (height * (texts.reduce((sum, text) => sum + wide(text), 0) + GAP * (texts.length - 1))) / 2;
  const made = texts.map((text, i) => {
    const place = [round(left + (wide(text) * height) / 2), footY, z];
    left += (wide(text) + GAP) * height;
    return {
      id: `word${n}${i ? 'b' : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: round(height * 0.16), drop: 0, color: INK, side: SIDE, float: false, shadow: false, spacing: SPACING },
      position: at(...place),
      ...(when ? { perform: pops(place, when) } : {}),
    };
  });
  made.push({
    // A space at each end: the card is cut to the word, and can clip the edge of a letter.
    id: `hindi${n}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: ` ${hindi} `, height: WORD.card, ink: DARK, bare: true },
    position: at(...under),
    ...(when ? { perform: pops(under, when + 0.2) } : {}),
  });
  objects.push(...made);
  return made.map((o) => o.id);
}

const props = [
  {
    build: 'studio', position: '0 0 0', contact: false, castShadow: false,
    params: { color: PAGE, floor: 0.1, strength: 0 },
    _comment: 'The page: one colour all round. Its floor is as good as none, so it does not cut the round of light behind the plant.',
  },
  {
    build: 'titlichakra', position: at(0, EYE, -FAR), contact: false,
    params: { far: FAR },
    _comment: 'The milkweed, the egg, the caterpillar, the pupa, the butterflies and the wheel of vine, and all they do.',
  },
];

const stage = {
  id: STAGE,
  _comment:
    'One milkweed stem (आक) on a plain pale page, so near that its leaf is as wide as half the picture: the child is as small as a ladybird. ' +
    'Made for the butterfly\'s life cycle, all of it drawn and played by `titlichakra` (app/src/builders/titlichakra.js). WRITTEN BY tools/build/butterflycycle.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.7, _comment: 'Kept only for its light: the page hides it.' },
  sun: { position: '-3.5 9 5', color: '#fff4e2', intensity: 1.7, _comment: 'Over the child\'s left shoulder: the caterpillar throws a soft shadow on its leaf.' },
  light: { sky: '#ffffff', ground: '#e4f2d6', intensity: 0.7 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: at(0, 1.2, -FAR), contact: 0.2 },
  start: { position: at(0, EYE, 0), facing: 0 },
  props,
};

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
if (old.steps.length !== STEPS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${STEPS.length} here`);
const steps = old.steps.map((was, i) => {
  if (!was.script.en.startsWith(STEPS[i].says)) throw new Error(`${LESSON} step ${i + 1} says "${was.script.en}", not "${STEPS[i].says}…"`);
  return { duration: was.duration, script: was.script, audio: was.audio, show: named(i + 1, STEPS[i]) };
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The life cycle of a butterfly on one big milkweed leaf, on a plain page, the child as small as a ladybird (sheet topic UKG EVS "Life cycle of a butterfly"). Everything is drawn and played by `titlichakra` (app/src/builders/titlichakra.js), and each line is seen as it is said: ' +
    'a butterfly lands; she leaves one pearly egg and it comes close (EGG); it cracks and a tiny striped caterpillar comes out, eats round bites out of the leaf, swells with every bite and pats its tummy (CATERPILLAR); ' +
    'it hangs from the twig in a J and a jade case closes over it from the top, then turns to glass so its folded wings are seen (PUPA); the case splits, the butterfly pulls herself out crumpled, opens her wings, flaps twice and flies away (BUTTERFLY); ' +
    'the four stand round a wheel of vine, each hopping as it is named, she lays an egg again and the wheel goes round once (LIFE CYCLE); at the end all four are on the plant. ' +
    'The voice says pupa, not cocoon, and so do the words. When each thing happens, for each language, is in CUES there. The layout comes from tools/build/butterflycycle.js: change it there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
