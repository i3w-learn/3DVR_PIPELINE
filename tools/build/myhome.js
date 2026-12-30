#!/usr/bin/env node
/**
 * Lay the "rooms of my home" lesson out: the house, and a walk through four rooms.
 *
 *   node tools/build/myhome.js     rewrites app/stages/gharkamre.json
 *                                  and app/lessons/evs-lkg-my-home.json
 *
 * The sheet's topic is "My home: walk through the rooms: kitchen, bedroom,
 * bathroom, living room". It is told as one girl's home and her day in it:
 *
 *   MY HOME        her house with its front off, like a doll's house; she
 *                  stands beside it, and the lamp of each room comes on
 *   KITCHEN        the gas stove: a pan on the lit burner, her mother stirring
 *   BEDROOM        she is in bed under her blanket, the night lamp on
 *   BATHROOM       she is in the tub in foam to her shoulders, with her duck
 *   LIVING ROOM    the baby on the sofa; and then the whole family round it
 *
 * ## Every room is a small set, made by hand
 *
 * One soft wall colour to a room (butter, lavender blue, aqua, peach), the
 * same in the doll's house and inside the room, a wooden floor, and two or
 * three clear things. The walls are `room` (app/src/builders/room.js) and
 * what is in them, with the people who move, is `homelife`
 * (app/src/builders/homelife.js). Outside every room is the same cream page
 * (`studio`). Each has one lamp with a warm glow.
 *
 * The five sets stand hundreds of metres apart, so nothing of one is seen
 * from another; the lesson puts the child in one for each step (`stand`) and
 * the view goes dark and comes back between them (app/src/behaviours/travel.js).
 * A step may also raise or lower the child a little, so that what the step is
 * about is level with their eyes: the bed, the tub and the sofa are low.
 *
 * ## The words
 *
 * There is no voice for a new sentence, so every line is one that was
 * recorded for another lesson, word for word in all four languages, and is
 * read out of that lesson's file here. So the voice says what is done in each
 * room and does not say the room's name: the name is written, on the same
 * cream board in every room. tools/build/carry-clips.js copies each
 * recording to this lesson's clip names.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, SPACING } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-my-home';
const STAGE = 'gharkamre';

/** The page every set stands on. */
const PAGE = '#ffe9cf';
/** A room: how wide, how deep and how high, and how far its back wall's face is from that wall's middle. */
const ROOM = { width: 6, depth: 5, height: 2.9, face: 0.075 };
/** The eyes of whoever is watching on a screen, above the ground they stand on. */
const EYE = 1.15;

/**
 * The five sets: how far to the right each is put, and where the child is
 * put in it (across from the middle of its back wall, how much higher than
 * usual, and how far out from that wall). A room has its wall colour (the
 * same as in the doll's house: `WALLS` in homelife.js), the band along the
 * foot of its walls, and its floor.
 */
const PLACES = {
  // Far enough that the roof is in the picture, and a little to the left, so the house, its name and the girl are all in front.
  house: { x: 0, stand: [-0.2, 0.3, 5.0] },
  // A step from the counter and a little higher: the child looks down into the pan.
  kitchen: { x: 300, stand: [-0.2, 0.05, 2.3], wall: '#f7dc93', dado: '#efc96f', floor: '#dab07c' },
  // Low, as if kneeling by the bed: her face on the pillow is level with the child's.
  bedroom: { x: 600, stand: [0, -0.3, 1.88], wall: '#9aa7e0', dado: '#8795d6', floor: '#c9a47a' },
  bathroom: { x: -300, stand: [0, -0.35, 2.05], wall: '#a6ded6', dado: '#f6faf8', floor: '#e3ece9' },
  // In front of the sofa and low: the baby is as big as it can be with the whole sofa in the picture.
  living: { x: 900, stand: [0, -0.15, 2.75], wall: '#f7c9a4', dado: '#eeb184', floor: '#dab07c' },
};
/** For the whole family the child steps back, and stands a little taller. */
const FAMILY_STAND = [0, -0.1, 3.0];

/** A point of a set, in the land's metres. */
const inSet = (place, x, y, z) => at(PLACES[place].x + x, y, ROOM.face + z);
const stand = (place, [x, y, z] = PLACES[place].stand) => inSet(place, x, y, z);
/** Where the child's eyes are in a set, in the set's own metres: the people of the set look there. */
const eyes = ([x, y, z]) => ({ x, y: EYE + y, z });

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const readJson = async (file) => JSON.parse(await fs.readFile(file, 'utf8'));

/* ---------------------------------------------------------------- names -- */

/**
 * A name on its board: the word in solid letters and its Hindi under it.
 * Every name is the same: letters one hand high and shallow, the same cream
 * board with a wooden edge (drawn by `homelife`), the Hindi in the middle of
 * it. Only the colour of the letters is the room's own.
 *
 * `spot` is the middle of the board's foot in its set: across, up and out
 * from the wall.
 */
const LETTER = 0.2, HINDI = 0.27, BOARD = 0.7, GAP = 0.5;
const BOARDS = {};
function sign(key, place, word, hindi, color, [x, foot, z]) {
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const words = word.split(' ');
  const across = (words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1)) * LETTER;
  // The Hindi is drawn on a see-through sheet this wide (glyph.js), and fills most of it.
  const shapes = [...hindi].filter((c) => !/[\u0900-\u0903\u093a-\u094f\u0951-\u0957\u0962\u0963]/.test(c)).length;
  const sheet = HINDI * 0.95 * Math.max(1, shapes * 0.62);
  BOARDS[place] = [x, foot, z, Math.round((Math.max(across, sheet * 0.85) + 0.36) * 100) / 100, BOARD];

  let left = -across / 2;
  const letters = words.map((text, i) => {
    const width = wide(text) * LETTER;
    const middle = left + width / 2;
    left += width + GAP * LETTER;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: LETTER, depth: 0.03, drop: 0, color, float: false, shadow: false, spacing: SPACING },
      position: inSet(place, x + middle, foot + 0.39, z + 0.045),
    };
  });
  return [
    ...letters,
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: HINDI, bare: true, ink: '#5a3418' },
      position: inSet(place, x, foot + 0.06, z + 0.03),
    },
  ];
}

const NAMES = [
  // On two posts in front of the house, to its left: over the roof it would be too high to read.
  ...sign('Home', 'house', 'MY HOME', 'मेरा घर', '#7b2fb5', [-2.6, 0.62, 1.5]),
  ...sign('Kitchen', 'kitchen', 'KITCHEN', 'रसोई', '#e8541c', [0.05, 1.86, 0.02]),
  ...sign('Bedroom', 'bedroom', 'BEDROOM', 'सोने का कमरा', '#3f4fb0', [0.5, 1.22, 0.02]),
  ...sign('Bathroom', 'bathroom', 'BATHROOM', 'स्नानघर', '#0f8a8f', [0, 1.2, 0.02]),
  ...sign('Living', 'living', 'LIVING ROOM', 'बैठक', '#c2255c', [0, 1.9, 0.02]),
];
const named = (key) => NAMES.filter((o) => o.id.startsWith(`word${key}`) || o.id === `hindi${key}`).map((o) => o.id);

/* ---------------------------------------------------------------- stage -- */

const props = [];
for (const [name, place] of Object.entries(PLACES)) {
  props.push({
    build: 'studio', position: at(place.x, 0, 0), contact: false, castShadow: false,
    params: { color: PAGE, radius: 45, floor: 18, shade: '#8a5a2a', strength: 0.36 },
    _comment: `The cream page the ${name} stands on.`,
  });
  if (place.wall) {
    props.push({
      build: 'room', position: at(place.x, 0, ROOM.depth / 2), contact: false, castShadow: false,
      params: { width: ROOM.width, depth: ROOM.depth, height: ROOM.height, windows: 0, wall: place.wall, dado: place.dado, floor: place.floor, ceiling: '#fbf5ea' },
      _comment: `The ${name}: three walls of one colour, open towards the child.`,
    });
  }
  const params = { set: name, eye: eyes(place.stand), board: BOARDS[name] };
  if (name === 'house') params.posts = true;
  if (name === 'living') Object.assign(params, { family: 6, mother: 0.32 });
  props.push({ build: 'homelife', position: inSet(name, 0, 0, 0), contact: false, params, _comment: `What is in the ${name}, and who.` });
}

/** The sitting room's own things: the sofa half a metre from the wall, so the grown-ups can stand behind it; a rug; a plant under the window. */
const SOFA_Z = 1.15;
props.push(
  { model: 'realsofa', position: inSet('living', 0, 0, SOFA_Z), contact: false, _comment: 'The brown sofa.' },
  { model: 'realrug', position: inSet('living', 0, 0.012, 2.5), rotation: '0 90 0', scale: '1.2 1 1.5', contact: false, castShadow: false, _comment: 'A rug in front of it.' },
  { model: 'realpottedplant', position: inSet('living', -2.05, 0, 0.5), scale: '0.9 0.9 0.9', _comment: 'A plant under the window.' },
  { model: 'realteddy', position: inSet('bedroom', 0.98, 0.585, 0.62), rotation: '0 -14 0', scale: '1.05 1.05 1.05', contact: false, _comment: 'Her teddy, sitting on the blanket at the foot of the bed.' },
);

const stage = {
  id: STAGE,
  _comment:
    'One home in five small sets, for the "rooms of my home" lesson: the house with its front off, like a doll\'s house, and its kitchen, bedroom, bathroom and sitting room. ' +
    'Each room is three walls of one soft colour (`room`) on a cream page (`studio`), with what is in it and who (`homelife`, app/src/builders/homelife.js). ' +
    'They stand hundreds of metres apart, so nothing of one is seen from another. The lesson puts the child in one of them for each step (`stand`); from one to the next the view goes dark and comes back. ' +
    'One sun for all five, on the child\'s left and a little behind them, so the back wall of every room is in the light and a shadow falls to the right and away. ' +
    'WRITTEN BY tools/build/myhome.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.6, _comment: 'Kept only for its light: the cream page is all that is seen.' },
  sun: { position: '-6.5 9 7.5', color: '#fff3e0', intensity: 1.35 },
  light: { sky: '#fff6e8', ground: '#ffe6c4', intensity: 0.85, _comment: 'Soft and warm: a wall in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: '0 0 -3', contact: 0.26, contactLift: 0.014, _comment: 'From the child to the back wall of a room, and to the far side of the doll\'s house.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props,
};

/* --------------------------------------------------------------- lesson -- */

/** A line as another lesson says it, in all four languages, and how long that lesson gives it. */
async function lineOf(lesson, stepNumber) {
  const step = (await readJson(lessonFile(lesson))).steps[stepNumber - 1];
  return { script: step.script, duration: step.duration };
}

/**
 * The baby: a small boy sitting with his legs crossed, in the middle of the
 * sofa, on both steps of the sitting room.
 */
const baby = { id: 'baby', model: 'childsit', position: inSet('living', 0, 0.44, SOFA_Z + 0.1), contact: false, turn: { period: 7, swing: 9 } };

/**
 * The grown-ups, in a row behind the sofa for "This is my family": the
 * grandfather, the grandmother and the father are models that stand as they
 * were made; the mother, between them, is the one who cooks in the kitchen
 * and is stood by `homelife` with the two children on the sofa.
 */
const BEHIND = 0.34;
const family = [
  { id: 'grandfather', model: 'realturbanman', position: inSet('living', -0.98, 0.012, BEHIND), rotation: '0 8 0', arrive: 'pop', contact: false },
  { id: 'grandmother', model: 'realgrandma', position: inSet('living', -0.34, 0.012, BEHIND), rotation: '0 4 0', arrive: 'pop', contact: false },
  { id: 'father', model: 'realman', position: inSet('living', 0.98, 0.012, BEHIND), rotation: '0 -8 0', scale: '0.96 0.96 0.96', arrive: 'pop', contact: false, clip: 'mixamo.com', clipSpeed: 0.8 },
];

/** The steps: where the child is put, whose line is said, and what is shown. */
const PLAN = [
  { place: 'house', line: ['eng-lkg-myself', 5], show: named('Home') },
  { place: 'kitchen', line: ['gk-lkg-kitchen-things', 2], show: named('Kitchen') },
  // Its own length: the lesson this line comes from has a game after the line now, and a longer step.
  { place: 'bedroom', line: ['eng-nur-feelings', 7], lasts: 8500, show: named('Bedroom') },
  { place: 'bathroom', line: ['evs-nur-good-habits', 4], show: named('Bathroom') },
  { place: 'living', line: ['evs-nur-my-family', 8], show: [...named('Living'), 'baby'] },
  { place: 'living', at: FAMILY_STAND, line: ['evs-nur-my-family', 9], show: [...named('Living'), 'baby', ...family.map((o) => o.id)] },
];

/** Going into a room takes a moment in the dark, so a step is a second longer than its line had. */
const steps = [];
for (const [i, part] of PLAN.entries()) {
  const { script, duration } = await lineOf(...part.line);
  steps.push({
    duration: (part.lasts ?? duration) + 1000,
    script,
    audio: `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`,
    show: part.show,
    stand: stand(part.place, part.at),
  });
}

const objects = [...NAMES, baby, ...family];
for (const o of [...objects, ...props]) if (o.model && !library[o.model]) throw new Error(`${o.model} is not in the library`);

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rooms of a home, as one girl\'s home and her day in it (sheet topic 101, "My home"). The child is put in one small set for each step and the view goes dark between them. ' +
    'Step 1, her house with its front off, like a doll\'s house, under MY HOME: she waves and holds a hand out to it, and the lamp of each room comes on in turn. ' +
    'Step 2, the kitchen: her mother stirs a pan on the lit burner of the gas stove. Step 3, the bedroom: she is in bed under her blanket, the night lamp on. ' +
    'Step 4, the bathroom: she is in the tub in foam to her shoulders, with her duck, and waves. Step 5, the sitting room: the baby on the sofa. ' +
    'Step 6, the same room: the grandparents and parents behind the sofa, the children on it. ' +
    'Each room has one soft wall colour, the same in the doll\'s house and inside it, and its name on the same cream board, with the Hindi under it. ' +
    'There is no voice for a new sentence, so each line is one recorded for another lesson: the voice says what is done in the room, and the room\'s name is written, not spoken. ' +
    'Words and layout both come from tools/build/myhome.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
