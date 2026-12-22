#!/usr/bin/env node
/**
 * Lay the "five senses" lesson out in the paved front yard of a town house.
 *
 *   node tools/build/fivesenses.js     rewrites app/stages/senseyard.json
 *                                      and app/lessons/evs-lkg-five-senses.json
 *
 * A boy stands in a stone-paved yard, with his house behind him and the town's
 * buildings over the yard walls, and shows each sense with the thing it
 * senses, ONE at a time: "Hello kids! We have five senses…", then
 *   eyes    he looks about under his hand, and a butterfly flutters past his
 *           face and settles on the sunflower beside him;
 *   ears    he holds his hands behind his ears, and the sparrow on the bird
 *           table beside him sings (its own call, after the voice);
 *   nose    he takes a long sniff, and a red rose stands in a glass of water on the table by him;
 *   tongue  he eats from his hand, and a ripe mango lies on the table;
 *   skin    he holds up his hands, and a soft teddy sits on the table.
 * The last step names all five again with all five things in view.
 *
 * The boy, what he does, and the arrows and rings that point at the part are
 * app/src/builders/bodychild.js (the body-parts boy); `near` stands him a
 * little further off than in that lesson, so that the thing he senses is in
 * view beside him. The sheet asked for these two topics: LKG EVS "Five
 * senses" and UKG EVS "Our sense organs".
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-lkg-five-senses';
const STAGE = 'senseyard';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };

/** How far off the boy stands for a part of the face, in metres from the child (bodychild `near`). */
const NEAR = -1.5;

/** The table on the child's right, and where its top is. */
const TABLE = { x: 1.12, z: -1.72, scale: [0.5, 0.9, 0.55] };
const TOP = library.realwoodtable.height * TABLE.scale[1];

/** The bird table and the sunflower on the child's left. */
const BIRDTABLE = { x: -1.02, z: -1.55 };
const SUNFLOWER = { x: -2.05, z: -2.35 };

/**
 * A name is read against the sky and the house, so it is dark and strong.
 * No two that follow one another are alike.
 */
const COLOURS = { title: '#c2185b', eyes: '#1565c0', ears: '#7b2fb5', nose: '#d42a20', tongue: '#ad1457', skin: '#00756b' };

/** Where a name hangs: over the boy's head, and clear of the things beside him. */
const WHERE = {
  word: { x: 0, y: 2.62, z: -3.4, most: 0.5, widest: 3.0 },
  hindi: { y: 2.03, height: 0.42 },
};

/**
 * The steps. `act` is what the boy does (a method of bodychild.js); `thing`
 * is the one thing in view with him.
 */
const HELLO = { key: 'Title', act: 'body', word: 'FIVE SENSES', hindi: 'पाँच इंद्रियाँ', color: COLOURS.title, length: 8000, say: { en: 'Hello kids! We have five senses. Let us learn about them.', hi: 'नमस्ते बच्चो! हमारी पाँच इंद्रियाँ हैं। चलो इनके बारे में सीखें।' } };
const SENSES = [
  { key: 'Eyes', act: 'eyes', thing: 'butterfly', word: 'EYES', hindi: 'आँखें', color: COLOURS.eyes, say: { en: 'These are our eyes. We see with our eyes. Look, a butterfly!', hi: 'ये हमारी आँखें हैं। आँखों से हम देखते हैं। देखो, एक तितली!' } },
  { key: 'Ears', act: 'ears', thing: 'sparrow', word: 'EARS', hindi: 'कान', color: COLOURS.ears, say: { en: 'These are our ears. We hear with our ears. Listen, a bird is singing!', hi: 'ये हमारे कान हैं। कानों से हम सुनते हैं। सुनो, चिड़िया गा रही है!' } },
  { key: 'Nose', act: 'nose', thing: 'rose', word: 'NOSE', hindi: 'नाक', color: COLOURS.nose, say: { en: 'This is our nose. We smell with our nose. The rose smells so sweet!', hi: 'यह हमारी नाक है। नाक से हम सूँघते हैं। गुलाब की खुशबू कितनी अच्छी है!' } },
  { key: 'Tongue', act: 'mouth', thing: 'mango', word: 'TONGUE', hindi: 'जीभ', color: COLOURS.tongue, say: { en: 'This is our tongue. We taste with our tongue. The mango tastes sweet!', hi: 'यह हमारी जीभ है। जीभ से हम स्वाद लेते हैं। आम मीठा लगता है!' } },
  { key: 'Skin', act: 'hands', thing: 'teddy', word: 'SKIN', hindi: 'त्वचा', color: COLOURS.skin, say: { en: 'This is our skin. We feel with our skin. The teddy is soft!', hi: 'यह हमारी त्वचा है। त्वचा से हम छूकर महसूस करते हैं। टेडी मुलायम है!' } },
];
const BYE = { act: 'body', length: 9000, say: { en: 'Eyes, ears, nose, tongue and skin. These are our five senses!', hi: 'आँखें, कान, नाक, जीभ और त्वचा। ये हैं हमारी पाँच इंद्रियाँ!' } };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = 8500;

/* ------------------------------------------------------- the place -- */

const wall = (x, z, turn, wide = 1) => ({ model: need('realyardwall'), position: at(x, 0, z), rotation: `0 ${turn} 0`, scale: `${n3(wide)} 1 1`, contact: false });
const tableTop = TABLE.z;
const props = [
  // The yard's floor: warm sandstone paving from wall to wall. The bare pale paving under it burnt out to
  // plain white in the sun; dyed this deep, its joints show and a shadow on it is dark.
  {
    build: 'path', position: '0 0 -3', contact: false, castShadow: false,
    params: { length: 20, width: 13.4, kerb: 0, surface: 'paving', tint: '#c2ad90', repeat: 15 },
  },
  // The house the boy lives in, straight ahead, its verandah facing the yard.
  { model: need('realverandahouse'), position: '0 0 -12.4', contact: false },
  // The yard walls: down both sides, and across the back on either side of the house, and behind the child.
  wall(-6.6, -5.1, 90), wall(-6.6, 1.1, 90), wall(6.6, -5.1, 90), wall(6.6, 1.1, 90),
  wall(-5.35, -8.3, 0, 0.42), wall(5.35, -8.3, 0, 0.42),
  wall(-3.3, 4.2, 180, 1.06), wall(3.3, 4.2, 180, 1.06),
  // The town beyond the walls: only the upper floors show over them.
  { model: need('realflatsfour'), position: '-19 0 -20', rotation: '0 20 0', contact: false },
  { model: need('realflatsfive'), position: '22 0 -24', rotation: '0 -15 0', contact: false },
  { model: need('realflatsnine'), position: '-30 0 -2', rotation: '0 80 0', contact: false },
  { model: need('realflatsnine'), position: '28 0 4', rotation: '0 -90 0', contact: false },
  { model: need('realflatsfive'), position: '4 0 24', rotation: '0 175 0', contact: false },
  // The yard's own things: pots of plants along the walls, a bench, a bicycle.
  { model: need('realpottedplant'), position: '-5.7 0 -7.4', scale: '0.85 0.85 0.85', contact: false },
  { model: need('realpottedplant'), position: '5.7 0 -7.4', rotation: '0 70 0', scale: '0.8 0.8 0.8', contact: false },
  { model: need('realpottedplant'), position: '-5.8 0 3.2', rotation: '0 140 0', scale: '0.8 0.8 0.8', contact: false },
  { model: need('realwoodbench'), position: '5.75 0 -3.2', rotation: '0 -90 0', contact: false },
  { model: need('realbicycle'), position: '-5.9 0 -2.6', rotation: '0 90 0', contact: false },
  { model: need('realdiamondkite'), position: '17 15 -34', rotation: '20 30 12', scale: '4.5 4.5 4.5', contact: false, castShadow: false },
  // Beside the boy: the sunflower and the bird table on the left, the table on the right.
  { model: need('realsunflower'), position: at(SUNFLOWER.x, 0, SUNFLOWER.z), rotation: '0 20 0', contact: false },
  { model: need('realbirdtable'), position: at(BIRDTABLE.x, 0, BIRDTABLE.z), rotation: '0 30 0', contact: false },
  { model: need('realwoodtable'), position: at(TABLE.x, 0, tableTop), scale: TABLE.scale.map(n3).join(' '), contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The paved front yard of a town house, for the five senses lesson: stone paving underfoot, the house with its verandah straight ahead, plain yard walls down both sides and behind, and over them only the upper floors of the town\'s buildings and a kite. ' +
    'No grass and no hills (Manas, 16 December 2026: too many lessons look out on the same green). Beside the middle of the yard stand a sunflower and a bird table on the left and a small table on the right, for the boy to see, hear, smell, taste and touch. ' +
    'WRITTEN BY tools/build/fivesenses.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, turn: 5, _comment: 'Dimmed so the sun, not the sky, lights the yard: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '-9 11 7', color: '#fff3e0', intensity: 2.2,
    _comment: 'To the child\'s left and a little behind: the boy\'s front is lit, and every shadow falls to the right and away across the paving.',
  },
  light: { sky: '#e6edf2', ground: '#b8ad9c', intensity: 0.26 },
  fog: { color: '#d6dfe4', near: 48, far: 180 },
  shadows: true,
  shadow: { extent: 12, mapSize: 3072, centre: '0 0 -2.2', contactLift: 0.015, _comment: 'A small box round the boy and the things beside him, so their shadows are sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);

const round = (v) => Number(v.toFixed(3));
const onTable = (dx, dz) => [round(TABLE.x + dx), round(TOP), round(TABLE.z + dz)];

/** The middle of the sunflower's face, just in front of it, where the butterfly settles: measured on the model at this size (its head is 1.24–1.43 m up and leans back from its stalk). */
const FLOWER = [round(SUNFLOWER.x - 0.04), 1.36, round(SUNFLOWER.z - 0.08)];

/**
 * The butterfly's part: it comes in from the left, flutters across in front of
 * the boy's face while he looks, turns over the table, and settles on the
 * sunflower; then it is up again and round, so a step held longer still moves.
 */
const butterfly = {
  id: 'butterfly', model: need('realbutterfly2'), scale: '2.8 2.8 2.8', contact: false,
  position: at(-0.85, 1.25, -0.95),
  perform: {
    moves: { fly: { clip: 'metarig|2', speed: 1.1 } },
    play: [{ t: 0, move: 'fly' }],
    bob: { high: 0.05, every: 0.6 },
    path: [
      { t: 0, at: [-0.85, 1.12, -0.95], pitch: 30 },
      { t: 1.6, at: [-0.25, 1.18, -0.9], pitch: 30 },
      { t: 3.0, at: [0.4, 1.12, -1.0], pitch: 30 },
      { t: 4.2, at: [0.62, 1.32, -1.7], pitch: 30 },
      { t: 5.6, at: [-0.75, 1.35, -1.95], pitch: 30 },
      { t: 6.8, at: FLOWER, yaw: 0, pitch: 70, stop: true },
      { t: 9.6, at: FLOWER, yaw: 0, pitch: 70, stop: true },
      { t: 10.8, at: [-1.3, 1.45, -1.4], pitch: 30 },
      { t: 12, at: [-0.85, 1.12, -0.95], pitch: 30 },
    ],
    loop: [0, 12],
  },
};

/**
 * The sparrow on the bird table: it hops about the edge of the platform and
 * turns its head this way and that, and sings once the voice has said "Listen".
 */
const PERCH = [round(BIRDTABLE.x + 0.04), 1.12, round(BIRDTABLE.z + 0.12)];
const hop = (dx, dz) => [round(PERCH[0] + dx), PERCH[1], round(PERCH[2] + dz)];
const sparrow = {
  id: 'sparrow', model: need('realsparrow2'), scale: '1.9 1.9 1.9', contact: false, sound: 'sparrow.mp3',
  position: at(...PERCH),
  perform: {
    path: [
      { t: 0, at: PERCH, yaw: 50, stop: true },
      { t: 1.2, at: PERCH, yaw: 50, stop: true, arc: 0.06 },
      { t: 1.45, at: hop(0.1, -0.02), yaw: 20, stop: true },
      { t: 2.6, at: hop(0.1, -0.02), yaw: 70, stop: true },
      { t: 3.4, at: hop(0.1, -0.02), yaw: 70, stop: true, arc: 0.06 },
      { t: 3.65, at: PERCH, yaw: 40, stop: true },
      { t: 4.4, at: PERCH, yaw: 40, pitch: -14, stop: true },
      { t: 6.2, at: PERCH, yaw: 40, pitch: -14, stop: true },
      { t: 6.6, at: PERCH, yaw: 40, stop: true },
      { t: 9, at: PERCH, yaw: 50, stop: true },
    ],
    loop: [0, 9],
    calls: 4.6,
  },
};

const glass = (id, dx, dz) => ({ id, model: need('realglass'), position: at(...onTable(dx, dz)), scale: '1.7 1.7 1.7', contact: false, arrive: 'pop' });
const rose = { id: 'rose', model: need('realrose'), position: at(...onTable(-0.15, 0.04)), rotation: '0 20 0', scale: '1.2 1.2 1.2', contact: false, arrive: 'pop' };
const roseGlass = glass('roseGlass', -0.15, 0.04);
const mango = { id: 'mango', model: need('realmango'), position: at(...onTable(-0.15, 0.06)), rotation: '0 -30 0', scale: '2.2 2.2 2.2', contact: false, arrive: 'pop' };
const teddy = { id: 'teddy', model: need('realteddy'), position: at(...onTable(-0.12, 0.02)), rotation: '0 -40 0', scale: '1.7 1.7 1.7', contact: false, arrive: 'pop' };

/** On the last step all five are in view at once, so the three on the table stand apart. */
const roseAll = { ...rose, id: 'roseAll', position: at(...onTable(-0.02, 0)) };
const roseGlassAll = glass('roseGlassAll', -0.02, 0);
const mangoAll = { ...mango, id: 'mangoAll', position: at(...onTable(-0.3, 0.08)) };
const teddyAll = { ...teddy, id: 'teddyAll', position: at(...onTable(0.28, -0.02)) };

const things = { butterfly, sparrow, rose, mango, teddy };

const acts = [HELLO, ...SENSES, BYE].map((step) => step.act).join(' ');
const child = { id: 'child', build: 'bodychild', position: '0 0 0', contact: false, params: { acts, height: 1.4, near: NEAR } };

const objects = [child, butterfly, sparrow, rose, roseGlass, mango, teddy, roseAll, roseGlassAll, mangoAll, teddyAll];
const { steps, add: step } = stepsFor(LESSON, tables, old);

const title = sign(HELLO.key, HELLO.word, HELLO.hindi, HELLO.color);
objects.push(...title);
const ids = (list) => list.map((one) => one.id);

step(HELLO.say, HELLO.length, { show: [...ids(title), child.id] });
for (const sense of SENSES) {
  const name = sign(sense.key, sense.word, sense.hindi, sense.color);
  objects.push(...name);
  const extra = sense.thing === 'rose' ? [roseGlass.id] : [];
  step(sense.say, LENGTH, { show: [...ids(name), child.id, things[sense.thing].id, ...extra] });
}
step(BYE.say, BYE.length, { show: [...ids(title), child.id, butterfly.id, sparrow.id, roseAll.id, roseGlassAll.id, mangoAll.id, teddyAll.id] });

/** The checker allows a place four different models; this yard has eleven, and the lesson five more. */
const BUDGET = {
  triangles: 215000,
  distinctProps: 16,
  why:
    'A yard is known by its things: the house, its walls, the town over them (three kinds of building), pots, a bench, a bicycle and a kite, and beside the boy a sunflower, a bird table and a table. ' +
    'All are light (the buildings are the heaviest, at 20,000 triangles for the largest). The boy is built in the headset and is not in the sum. ' +
    'The checker counts the yard twice over because of its sun shadows; the five buildings of the town make up most of it. ' +
    'Each step adds one more thing: a butterfly, a sparrow, a rose, a mango or a teddy.',
};

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The five senses, shown by a real boy in the paved front yard of his house, one sense at a time, each with a real thing being sensed. ' +
    '"Hello kids!" first, under FIVE SENSES. Then EYES: he looks about under his hand and a butterfly flutters past his face and settles on the sunflower. ' +
    'EARS: hands behind his ears, and the sparrow on the bird table sings once the voice has said "Listen". NOSE: a long sniff, with a red rose in a glass of water on the table. ' +
    'TONGUE: he eats from his hand, with a ripe mango on the table. SKIN: he holds up his open hands, with a soft teddy on the table. ' +
    'A dark arrow and a ring point at each part (bodychild.js); the name hangs over him in solid letters with its Hindi on a card. The last step names all five with all five things in view. ' +
    'Covers the sheet\'s LKG EVS "Five senses" and UKG EVS "Our sense organs". ' +
    `What he does on each step is \`acts\` ("${acts}"). Words, layout and the place all come from tools/build/fivesenses.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
