#!/usr/bin/env node
/**
 * Lay out the Hindi poem "हाथी राजा कहाँ चले" as a little play, and write
 * its place.
 *
 *   node tools/build/kavitahathi.js
 *     writes app/stages/hathimanch.json and app/lessons/hin-nur-kavita-hathi.json
 *
 * The poem, a line a step (tools/lib/rhyme.js): a greeting under the poem's
 * name, its six lines, the whole poem together, and goodbye. Said in Hindi
 * in every language; the English, Marathi and Odia clips add the meaning.
 *
 * ## One stand, one King
 *
 * There is one low round stand in front of the child, on a cream page
 * (`studio`), with a warm card behind it. Nothing else is in the world. On
 * it the poem is played by the Elephant King, big and blue-grey, in his red
 * cloth and gold crown, and by the girl who calls him: both drawn, with the
 * stand and all that comes up on it, by `hathiraja`
 * (app/src/builders/hathiraja.js). Each line adds the one thing it names:
 *
 *   हाथी राजा कहाँ चले?       he walks across, swaying          हाथी
 *   सूँड हिला कर कहाँ चले?    he swings his trunk                सूँड
 *   मेरे घर भी आओ ना,         her house comes up; he comes       घर
 *   हलवा-पूरी खाओ ना।         a plate comes up; he eats          हलवा-पूरी
 *   आओ बैठो कुर्सी पर,         a little chair comes up; he sits   कुर्सी
 *   कुर्सी बोली चर-चर-चर!     it rocks, and gently gives way     चर-चर-चर
 *
 * The stand is 0.45 m high and the King three metres off, so he is about
 * half the picture high, and his eyes are level with the child's. Nobody is
 * moved: no step has a `stand`.
 *
 * ## The words
 *
 * One word a step, on one cream board with a wooden edge, over the girl's
 * house: the word in Hindi, big (written by `hathiraja`: the solid letters
 * have no Hindi vowel signs), and its English under it in solid letters
 * (these are the lesson's objects).
 *
 * What is said, and its recordings, are the lesson's own and are not changed
 * here: they are read out of the lesson file as it stands and written back.
 * No step is shorter than it was.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, SPACING } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-nur-kavita-hathi';
const STAGE = 'hathimanch';

/** The page the stand is on. */
const PAGE = '#ffeccf';
/** The eyes of whoever is watching on a screen, above the ground they stand on. */
const EYE = 1.25;
/** The stand: how high its top is, and how far the card at its back is from the child. */
const TOP = 0.45, CARD = 3.9;
/** How big the King is: 1 is 1.7 m to the top of his head. */
const SIZE = 1;

/** A point of the play (across from the stand's middle, up from its top, out from its card), in the land's metres. */
const onStand = (x, y, z) => at(x, TOP + y, z - CARD);

/** Each step's word: in Hindi on the board, in English under it. */
const WORDS = [
  ['हाथी राजा', 'ELEPHANT KING'],
  ['हाथी', 'ELEPHANT'],
  ['सूँड', 'TRUNK'],
  ['घर', 'HOME'],
  ['हलवा-पूरी', 'HALWA PURI'],
  ['कुर्सी', 'CHAIR'],
  ['चर-चर-चर', 'CREAK'],
  ['हाथी राजा', 'ELEPHANT KING'],
  ['टाटा', 'BYE'],
];
/** No step may be shorter than this: what the lesson gave it before, and the last a little more, for his trumpet after the voice. */
const LEAST = [12000, 7580, 8200, 8200, 6960, 7580, 8500, 23460, 10500];

/** The board: the middle of its foot (across, up, out), how tall it is, how tall its Hindi letters are and its English ones. */
const BOARD = { x: 1.95, y: 1.98, z: 0.02, high: 0.8, hindi: 0.34, english: 0.14 };
const ENGLISH = '#3d5f92';
/** The room between two words of a name, in letter heights. */
const GAP = 0.5;

const font = await loadFont();
const readJson = async (file) => JSON.parse(await fs.readFile(file, 'utf8'));
const round = (n) => Math.round(n * 1000) / 1000;

/* ---------------------------------------------------------------- words -- */

const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
/** How wide a name is in solid letters, in metres. */
const across = (name) => (name.split(' ').reduce((sum, text) => sum + wide(text), 0) + GAP * (name.split(' ').length - 1)) * BOARD.english;

/** A name in solid letters along the foot of the board: one object for each of its words. */
function english(name) {
  const key = name.split(' ').map((w) => w[0] + w.slice(1).toLowerCase()).join('');
  const words = name.split(' ');
  let left = -across(name) / 2;
  return words.map((text, i) => {
    const width = wide(text) * BOARD.english;
    const middle = left + width / 2;
    left += width + GAP * BOARD.english;
    return {
      id: `word${key}${words.length > 1 ? i + 1 : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: BOARD.english, depth: 0.02, drop: 0, color: ENGLISH, float: false, shadow: false, spacing: SPACING },
      position: onStand(BOARD.x + middle, BOARD.y + 0.09, BOARD.z + 0.03),
    };
  });
}

const NAMES = new Map();
for (const [, name] of WORDS) if (!NAMES.has(name)) NAMES.set(name, english(name));
const objects = [...NAMES.values()].flat();
// His trumpet is the sound of the poem's name: `hathiraja` asks for it when he lifts his trunk.
const VOICE = NAMES.get('ELEPHANT KING')[0];
VOICE.sound = 'elephant.mp3';

/* ---------------------------------------------------------------- stage -- */

const props = [
  {
    build: 'studio', position: at(0, 0, 0), contact: false, castShadow: false,
    params: { color: PAGE, radius: 45, floor: 18, shade: '#8a5a2a', strength: 0.36 },
    _comment: 'The cream page: all there is behind and under the stand.',
  },
  {
    build: 'hathiraja', position: onStand(0, 0, 0), contact: false,
    params: {
      eye: { x: 0, y: EYE - TOP, z: CARD },
      size: SIZE,
      words: WORDS.map(([hindi]) => hindi),
      wide: WORDS.map(([, name]) => round(across(name))),
      board: { x: BOARD.x, y: BOARD.y, z: BOARD.z },
      high: BOARD.high,
      letters: BOARD.hindi,
      voice: VOICE.id,
    },
    _comment: 'The stand, the card, the Elephant King, the girl, and what each line of the poem brings up: her house, the plate, the chair.',
  },
];

const stage = {
  id: STAGE,
  _comment:
    'The little stage (मंच) of the poem "हाथी राजा कहाँ चले": one low round stand in front of the child on a cream page (`studio`), a warm card behind it, and on it the Elephant King and the girl who calls him. ' +
    '`hathiraja` (app/src/builders/hathiraja.js) draws all of it and plays the poem a line a step: he walks across swaying, swings his trunk, comes to her house, eats her puris, sits on her little chair, and the chair creaks and gives way. ' +
    'The child is not moved: the King is three metres off, about half the picture high, level with their eyes. ' +
    'The sun is on the child\'s left and a little behind them, so the front of everything is in the light and a shadow falls to the right and away. ' +
    'WRITTEN BY tools/build/kavitahathi.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.6, _comment: 'Kept only for its light: the cream page is all that is seen.' },
  sun: { position: '-6.5 9 7.5', color: '#fff3e0', intensity: 1.35 },
  light: { sky: '#fff6e8', ground: '#ffe6c4', intensity: 0.85, _comment: 'Soft and warm: a side in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: at(0, 0, -2.8), contact: 0.26, contactLift: 0.014, _comment: 'The stand and all that is on it.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props,
};

/* --------------------------------------------------------------- lesson -- */

// What is said, its recordings and how long each step is are the lesson's own: read from it as it stands, and written back.
const old = await readJson(lessonFile(LESSON));
if (old.steps.length !== WORDS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are words for ${WORDS.length}`);
const steps = old.steps.map((was, i) => {
  const step = { duration: Math.max(was.duration, LEAST[i]), script: was.script };
  if (was.audio) step.audio = was.audio;
  step.show = NAMES.get(WORDS[i][1]).map((o) => o.id);
  return step;
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "हाथी राजा कहाँ चले", a line a step, played on one low round stand on a plain cream page (sheet topic "कविता: हाथी राजा"). The child is not moved. ' +
    'The Elephant King, the girl, the stand and everything on it are drawn by `hathiraja` (app/src/builders/hathiraja.js), and each line is seen as it is said: ' +
    'step 1, he lifts his trunk to the class and she waves; step 2, he walks in from the left swaying from side to side, and trumpets; step 3, he turns and swings his trunk; ' +
    'step 4, her house comes up, its door opens, she calls him and he comes; step 5, a plate of halwa and puris comes up and he eats two puris with his trunk; ' +
    'step 6, a little chair comes up behind him and he backs up and sits on it; step 7, it rocks three times and gently gives way under him, and they laugh; ' +
    'step 8, the whole play again, quickly, for the class to say the poem with; step 9, he waves his trunk, walks on his way and trumpets. ' +
    'Each step has one word on one cream board: Hindi, big, written by `hathiraja`, with its English under it in solid letters (the solid letters have no Hindi vowel signs). ' +
    'The trumpet is the `sound` of the first word of the name. Said in Hindi in every language, with the meaning in English, Marathi and Odia. ' +
    'The words said are kept from the lesson as it stands; the layout comes from tools/build/kavitahathi.js: change it there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
