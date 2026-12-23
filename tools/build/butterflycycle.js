#!/usr/bin/env node
/**
 * Lay out "Life cycle of a butterfly" on one big milkweed leaf, and write its
 * place.
 *
 *   node tools/build/butterflycycle.js
 *     writes app/stages/titlichakra.json and
 *            app/lessons/evs-ukg-butterfly-life-cycle.json
 *
 * One plain pale page; one soft sage milkweed stem close to the child, with a
 * big leaf and a twig over it. On it one life is seen, a step a line: the egg,
 * the caterpillar that eats and grows, the green case, the wings in it, the
 * butterfly, and at the end the four of them on a ring of vine. The set comes
 * close for every act and goes back after it. All of that is drawn and played
 * by `titlichakra` (app/src/builders/titlichakra.js); this file lays the words
 * over it.
 *
 * One word a step, always in the same place, high on the left where nothing
 * of the play stands: solid letters, and the Hindi under them. The words do
 * not move with the set.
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
/**
 * The word of each step, how the step's English begins (to be sure the two
 * still agree), and how long the step is at the least, in milliseconds: a step
 * never gets shorter than it is in the lesson file. When a word lands is
 * different in each language, so `titlichakra` brings it in (CUES.word there).
 */
const STEPS = [
  { word: LIFE, says: 'Hello kids!' },
  { word: EGG, long: 11700, says: 'A butterfly lays' },
  { word: CAT, long: 11000, says: 'Look! The egg' },
  { word: CAT, long: 11000, says: 'The caterpillar is very' },
  { word: CAT, says: 'It eats so much' },
  { word: PUPA, long: 13500, says: 'Now the caterpillar' },
  { word: PUPA, long: 11500, says: 'Inside the pupa' },
  { word: FLY, long: 10000, says: 'The pupa opens' },
  { word: FLY, says: 'The butterfly dries' },
  { word: LIFE, says: 'Egg, caterpillar' },
  { word: FLY, says: 'Well done' },
];

/** Where the word is, in dots: its middle, the foot of its letters, the foot of the Hindi; and in metres its tallest, widest, and the Hindi's height. */
const WORD = { x: 292, foot: 132, hindi: 208, most: 0.33, widest: 2.35, card: 0.36 };
const INK = '#7a3fc4', SIDE = '#4d2390', DARK = '#35204f';

const font = await loadFont();
const round = (n) => Math.round(n * 1000) / 1000;
/** A place of the picture as a place in the land, as far off as the plant. */
const spot = (x, y, far = FAR) => [round(((x - VIEW.cx) * far) / VIEW.f), round(EYE - ((y - VIEW.cy) * far) / VIEW.f), round(-far)];
const objects = [];
/** The word of step `n`. A word that was there on the step before is already there. */
function named(n, { word: [word, hindi] }) {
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
      params: { char: text, height, depth: round(height * 0.16), drop: 0, color: INK, side: SIDE, float: false, shadow: false, halo: 0, curves: 8, bevels: 2, spacing: SPACING },
      position: at(...place),
    };
  });
  made.push({
    // A space at each end: the card is cut to the word, and can clip the edge of a letter.
    id: `hindi${n}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: ` ${hindi} `, height: WORD.card, ink: DARK, bare: true },
    position: at(...under),
  });
  objects.push(...made);
  return made.map((o) => o.id);
}

const props = [
  {
    build: 'studio', position: '0 0 0', contact: false, castShadow: false,
    params: { color: PAGE, floor: 0.1, strength: 0 },
    _comment: 'The page: one colour all round. Its floor is as good as none, so it cuts nothing of the plant.',
  },
  {
    build: 'titlichakra', position: at(0, EYE, -FAR), contact: false,
    params: { far: FAR },
    _comment: 'The milkweed, the egg, the caterpillar, the pupa, the butterflies and the ring of vine, and all they do.',
  },
];

const stage = {
  id: STAGE,
  _comment:
    'One milkweed stem (आक) on a plain pale page, in a quiet sage green: the child is as small as a ladybird. ' +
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
  return { duration: Math.max(was.duration, STEPS[i].long ?? 0), script: was.script, audio: was.audio, show: named(i + 1, STEPS[i]) };
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The life cycle of a butterfly on one big milkweed leaf, on a plain page, the child as small as a ladybird (sheet topic UKG EVS "Life cycle of a butterfly"). Everything is drawn and played by `titlichakra` (app/src/builders/titlichakra.js), and each line is seen as it is said. The plant is a quiet sage, and for every act the set (never the child) comes slowly close, holds, and goes back: ' +
    'a butterfly lands and waves; she touches her tail to the leaf and leaves one pearly egg (EGG); a crack runs round it and a tiny striped caterpillar climbs out, rubs its tummy, bites round pieces out of the leaf and grows in three stages (CATERPILLAR); ' +
    'it hangs from the twig in a J and a jade case grows over it, then turns to glass so its folded wings are seen (PUPA); the case splits from the bottom, the butterfly climbs out crumpled, pumps her wings open and flies off in a loop (BUTTERFLY); ' +
    'the four stand on a ring of vine, each coming forward as it is named, she lays an egg again and a light runs round the ring (LIFE CYCLE); at the end all four are on the plant and butterflies fly in. ' +
    'The voice says pupa, not cocoon, and so do the words. When each thing happens, for each language, is in CUES there. The layout comes from tools/build/butterflycycle.js: change it there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
