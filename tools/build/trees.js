#!/usr/bin/env node
/**
 * Lay the "trees around us" lesson out as a walk down a village lane.
 *
 *   node tools/build/trees.js     rewrites app/stages/treelane.json
 *                                 and app/lessons/evs-nur-trees.json
 *
 * The child walks a lane of packed earth through a village, mud walls and
 * houses on both sides, and stops at one tree at a time, each standing in
 * the lane where a village has it: "Hello kids!", then
 *   mango    a mango falls from the tree at the boy's feet;
 *   neem     the boy cleans his teeth with a neem twig (a datun);
 *   banyan   the boy sits on a rope cot in its deep shade, by a resting buffalo;
 *   coconut  a coconut drops from the top of the palm with a thud;
 *   banana   a bunch of bananas hangs under the leaves; the boy reaches up to it;
 *   peepal   on its round platform, with red threads round the trunk, two
 *            parrots fly in to their nest;
 *   plant    the boy waters a sapling he has planted, and it grows;
 * and "Let us save trees!" at the end.
 *
 * The boy, the twig, the can and its water, the banyan's hanging roots, the
 * peepal's platform and threads are app/src/builders/treelife.js; where
 * everything stands is app/src/builders/tree-plan.js. The sheet asked for
 * Nursery EVS "Trees around us" and, from UKG, "Save water, save trees".
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, BUFFALO, COT, PLATFORM, STOPS, TREE_COLOURS, walkSeconds } from '../../app/src/builders/tree-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-nur-trees';
const STAGE = 'treelane';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const sized = (id, tall) => n3(tall / library[need(id)].height);

/* ------------------------------------------------------- the trees -- */

/** Each stop's tree: its model, how tall it is drawn, which way it is turned. */
const TREES = {
  mango: { model: 'realmangotreedeep', tall: 7.2, yaw: 20 },
  neem: { model: 'realneem', tall: 6.6, yaw: 0 },
  banyan: { model: 'realbigjungletree', tall: 11, yaw: 40 },
  coconut: { model: 'realpalms', tall: 10, yaw: 0 },
  banana: { model: 'realbananaplant', tall: 4.2, yaw: 10 },
  peepal: { model: 'realsapling', tall: 9.5, yaw: -30, y: PLATFORM.high - 0.05 },
};

const tree = (name) => {
  const { model, tall, yaw, y = 0 } = TREES[name];
  const [x, z] = STOPS[name].tree;
  const s = sized(model, tall);
  return { model: need(model), position: at(x, y, z), rotation: `0 ${yaw} 0`, scale: `${s} ${s} ${s}`, contact: false };
};

/* ------------------------------------------------------- the place -- */

const wall = (x, z, turn, wide = 1) => ({ model: need('realmudwall'), position: at(x, 0, z), rotation: `0 ${turn} 0`, scale: `${n3(wide)} 1 1`, contact: false });
const house = (model, x, z, turn) => ({ model: need(model), position: at(x, 0, z), rotation: `0 ${turn} 0`, contact: false });

/**
 * One side of the lane, from behind the child to its far end: a house, a
 * length of wall, a house, a length of wall… with no gap between, so nothing
 * beyond is seen but roofs and sky. `side` is -1 (left) or 1 (right); the
 * houses face the lane. How long each house is along the lane is its model's
 * width (it is turned side-on).
 */
const HOUSES = ['realmudhouse', 'realthatchhouse', 'realverandahouse', 'realoldhouse'];
const FRONT = 9.4;
function row(side, order, walls, from = 12, to = -78) {
  const out = [];
  let z = from, i = 0;
  while (z > to) {
    const model = HOUSES[order[i % order.length]];
    const long = library[model].width, deep = library[model].depth;
    out.push(house(model, side * (FRONT + deep / 2 + 0.3), z - long / 2, side < 0 ? 90 : -90));
    z -= long;
    const gap = walls[i % walls.length];
    out.push(wall(side * (FRONT + 0.4), z - gap / 2, 90, (gap + 0.2) / library.realmudwall.width));
    z -= gap;
    i += 1;
  }
  return out;
}

/** A second row of roofs over the first, and over the walls: what a village looks like from inside it. */
function backRow(side, order, from = 8, to = -76) {
  const out = [];
  let z = from, i = 0;
  while (z > to) {
    const model = HOUSES[order[i % order.length]];
    out.push(house(model, side * 24, z, side < 0 ? 90 + 8 * (i % 3) : -90 - 8 * (i % 3)));
    z -= library[model].width + 1.5;
    i += 1;
  }
  return out;
}

const props = [
  // The lane: packed earth, browner and more trodden than the ground beside it, worn by feet and cart wheels.
  { build: 'path', contact: false, castShadow: false, position: '0 0 -32', params: { length: 92, width: 18.8, kerb: 0, surface: 'drymud', repeat: 70, tint: '#f1f4fb' } },
  // (Pale dry mud, a village lane's own floor: the earth it was first came out mustard orange in the sun, and a tree's shadow hardly showed on it.)
  // The six trees of the lesson, each in its place in the lane.
  ...Object.keys(TREES).map(tree),
  // The village down both sides, and the roofs of the row behind.
  ...row(-1, [0, 1, 2, 3, 0, 2, 3], [4.2, 3.4, 5.5, 3.8]),
  ...row(1, [2, 1, 0, 3, 2, 0, 3], [3.6, 5.0, 4.0, 3.2]),
  ...backRow(-1, [3, 0, 2]), ...backRow(1, [2, 3, 0]),
  // The far end of the lane: a house across it, and walls either side.
  house('realoldhouse', 0, -80, 0), wall(-7.2, -78.5, 0, 0.62), wall(7.2, -78.5, 0, 0.62),
  // Behind the child: where the lane comes from, a gate between two lengths of wall, and roofs beyond.
  { model: need('realwoodgate'), position: '0 0 9', rotation: '0 90 0', contact: false },
  wall(-5.2, 9, 0, 1.22), wall(5.2, 9, 0, 1.22),
  house('realmudhouse', -5, 15, 180), house('realthatchhouse', 6, 14.5, 180),
  // A village's own things along the lane.
  { model: need('realhaybale'), position: '8.0 0 -44', rotation: '0 30 0', scale: '2 2 2', contact: false },
  { model: need('realhaybale'), position: '8.4 0 -45.2', rotation: '0 80 0', scale: '2 2 2', contact: false },
  // In the banyan's shade: a rope cot and a buffalo resting.
  { model: need('realcharpai'), position: at(COT.x, 0, COT.z), rotation: `0 ${COT.turn} 0`, scale: '1.25 1.25 1.25', contact: false },
  { model: need('realbuffalo'), position: at(BUFFALO.x, 0, BUFFALO.z), rotation: `0 ${BUFFALO.turn} 0`, contact: false },
  // Two younger banana plants beside the one in the lesson: banana plants grow in a clump.
  { model: need('realbananaplant'), position: at(STOPS.banana.tree[0] - 1.3, 0, STOPS.banana.tree[1] - 0.9), rotation: '0 130 0', scale: '0.8 0.8 0.8', contact: false },
  { model: need('realbananaplant'), position: at(STOPS.banana.tree[0] - 0.4, 0, STOPS.banana.tree[1] - 1.7), rotation: '0 250 0', scale: '0.65 0.65 0.65', contact: false },
  // The trees, the boy and the things only this lesson has (treelife.js).
  { build: 'treelife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A lane of packed earth through a village, for the "trees around us" lesson, walked from one end to the other: mud and thatched houses with mud walls between them down both sides, a gate behind the child and a house across the far end, so nothing beyond is seen but roofs and sky. ' +
    'No grass and no hills (Manas, 16 December 2026: too many lessons look out on the same green). In the lane stand the six trees of the lesson, left and right by turns, each near enough to the walk to throw its shadow across it: mango, neem, banyan, coconut, banana and peepal. ' +
    'WRITTEN BY tools/build/trees.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116, _comment: 'Dimmed so the sun, not the sky, lights the lane: that is what makes a shadow dark.' },
  ground: { color: 'earth_color.jpg', normal: 'earth_normal.jpg', rough: 'earth_rough.jpg', ao: 'earth_ao.jpg', repeat: 60 },
  sun: {
    position: '-11 12 6', color: '#fff3e0', intensity: 2.3,
    _comment: 'Low and to the child\'s left, a little behind: every tree throws its shadow to the right and away across the lane.',
  },
  light: { sky: '#dde7ee', ground: '#a8926e', intensity: 0.27 },
  fog: { color: '#d6dfe4', near: 40, far: 130 },
  shadows: true,
  shadow: { extent: 26, mapSize: 3072, centre: '0 0 -8', contactLift: 0.02 },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const round = (v) => Number(v.toFixed(3));

/**
 * A name hangs in the air in front of the child at each stop, a little up,
 * between them and the tree: over the boy's head, under the crown.
 */
const WHERE = { word: { x: 0, y: 2.45, z: -4.2, most: 0.44, widest: 2.5 }, hindi: { y: 1.89, height: 0.4 } };
/**
 * How far to the side of the child each tree's name hangs, in metres: on the side away from the tree, beside
 * its crown and not across it. (The names were first hung straight ahead and big, and each covered the very
 * tree it named.)
 */
const ASIDE = { mango: 2.3, neem: -2.3, banyan: 1.3, coconut: -2.3, banana: 3.5, peepal: -2.4 }; // banana: at 1.9 its yellow name hung across the peepal down the lane and could not be read
const sign = signs(font, WHERE);
const nameAt = (act, key, word, hindi, color) => {
  const [x, z] = STOPS[act].stand;
  return sign(key, word, hindi, color, { x: x + (ASIDE[act] ?? 0), z });
};

const STEPS = [
  { act: 'hello', key: 'Title', word: 'TREES', hindi: 'पेड़', length: 8000, say: { en: 'Hello kids! Let us walk down the lane and meet the trees around us.', hi: 'नमस्ते बच्चो! चलो गली में चलें और अपने आसपास के पेड़ों से मिलें।' } },
  { act: 'mango', key: 'Mango', word: 'MANGO', hindi: 'आम का पेड़', say: { en: 'This is a mango tree. It gives us sweet mangoes.', hi: 'यह आम का पेड़ है। यह हमें मीठे आम देता है।' } },
  { act: 'neem', key: 'Neem', word: 'NEEM', hindi: 'नीम का पेड़', say: { en: 'This is a neem tree. Its twig cleans our teeth.', hi: 'यह नीम का पेड़ है। इसकी दातुन से हम दाँत साफ़ करते हैं।' } },
  { act: 'banyan', key: 'Banyan', word: 'BANYAN', hindi: 'बरगद का पेड़', say: { en: 'This is a banyan tree. It is very big and gives us cool shade.', hi: 'यह बरगद का पेड़ है। यह बहुत बड़ा है और हमें ठंडी छाया देता है।' } },
  { act: 'coconut', key: 'Coconut', word: 'COCONUT', hindi: 'नारियल का पेड़', say: { en: 'This is a coconut tree. It is very tall and gives us coconuts.', hi: 'यह नारियल का पेड़ है। यह बहुत ऊँचा है और हमें नारियल देता है।' } },
  { act: 'banana', key: 'Banana', word: 'BANANA', hindi: 'केले का पेड़', say: { en: 'This is a banana plant. It gives us bananas.', hi: 'यह केले का पेड़ है। यह हमें केले देता है।' } },
  { act: 'peepal', key: 'Peepal', word: 'PEEPAL', hindi: 'पीपल का पेड़', say: { en: 'This is a peepal tree. Birds make their nests in it.', hi: 'यह पीपल का पेड़ है। इस पर चिड़ियाँ घोंसला बनाती हैं।' } },
  { act: 'plant', key: 'Plant', word: 'PLANT A TREE', hindi: 'पेड़ लगाओ', say: { en: 'Let us plant a tree and give it water every day.', hi: 'चलो एक पेड़ लगाएँ और रोज़ उसे पानी दें।' } },
  { act: 'bye', key: 'Save', word: 'SAVE TREES', hindi: 'पेड़ बचाओ', length: 9000, say: { en: 'Trees give us fruit, shade and fresh air. Let us save trees!', hi: 'पेड़ हमें फल, छाया और ताज़ी हवा देते हैं। चलो पेड़ बचाएँ!' } },
];
for (const step of STEPS) step.color = TREE_COLOURS[step.act] ?? TREE_COLOURS.plant;

/** How long a step stays up, in milliseconds, not counting the walk to it; `content:timing` lengthens any its clip outlasts. */
const LENGTH = 8500;

const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);
const ids = (list) => list.map((one) => one.id);

/* The few real things that move on their own: a falling mango and coconut, the bananas, the parrots and their nest. */
const walkIn = Object.fromEntries(ACTS.map((act) => [act, walkSeconds(act)]));
const things = {};

/**
 * The peepal's nest, in the fork of its branches on the side the child sees,
 * and two parrots that fly in to it while the voice says so. Their times are
 * seconds into the step, which begins with the walk to the tree, so the walk
 * is added: they are circling far off as the child walks up, and come in
 * after the child has stopped.
 */
const [px, pz] = STOPS.peepal.tree;
const NEST = [round(px - 0.5), 3.2, round(pz + 0.75)];
const nest = { id: 'nest', model: need('realnest'), position: at(...NEST), rotation: '0 20 0', scale: '2.6 2.6 2.6', contact: false };
const PARROT_MOVES = {
  fly: { clip: 'Land', from: 0.73, to: 1.46, speed: 2.1, back: true },
  fold: { clip: 'Land', from: 1.46, to: 2.35, speed: 1.5, once: true },
  sit: { clip: 'Land', from: 2.4, to: 2.9, speed: 0.4, back: true },
};
const parrot = (id, perch, from, lands, late, sitYaw) => {
  const w = walkIn.peepal + late;
  const r = (v) => v.map(round);
  return {
    id, model: need('realparrot'), position: at(...from), scale: '3.1 3.1 3.1', contact: false,
    perform: {
      moves: PARROT_MOVES,
      play: [{ t: 0, move: 'fly' }, { t: round(w + lands), move: 'fold', fade: 0.15 }, { t: round(w + lands + 0.55), move: 'sit', fade: 0.2 }],
      path: [
        { t: 0, at: r(from) },
        { t: round(w * 0.6), at: r([from[0] - 2.5, from[1] - 0.6, from[2] - 2.5]) },
        { t: round(w), at: r([perch[0] + 3.2, perch[1] + 1.2, perch[2] + 2.4]) },
        { t: round(w + lands * 0.6), at: r([perch[0] + 1.1, perch[1] + 0.5, perch[2] + 0.8]) },
        { t: round(w + lands), at: r(perch), yaw: sitYaw, stop: true },
        { t: round(w + lands + 3), at: r(perch), yaw: sitYaw + 30, stop: true },
        { t: round(w + lands + 5), at: r(perch), yaw: sitYaw, stop: true },
      ],
      bank: 0.5,
    },
  };
};
things.peepal = [
  nest,
  parrot('parrot1', [NEST[0] + 0.3, NEST[1] + 0.06, NEST[2] + 0.05], [px + 11, 7.5, pz + 9], 2.6, 0.4, -40),
  parrot('parrot2', [NEST[0] - 0.36, NEST[1] + 0.08, NEST[2] + 0.1], [px + 13, 8.2, pz + 6], 2.9, 1.3, 20),
];
things.plant = [nest];
things.bye = [nest];
objects.push(...things.peepal);

for (const s of STEPS) {
  const name = nameAt(s.act, s.key, s.word, s.hindi, s.color);
  objects.push(...name);
  const [x, z] = STOPS[s.act].stand;
  const length = (s.length ?? LENGTH) + Math.round(walkIn[s.act] * 1000);
  step(s.say, length, { show: [...ids(name), ...(things[s.act] ?? []).map((t) => t.id)], stand: `${round(x)} 0 ${round(z)}` });
}

const BUDGET = {
  triangles: 252000,
  drawCalls: 170,
  distinctProps: 16,
  why:
    'A village lane is known by its trees and its houses: six trees (each a different kind, which is the lesson), four kinds of house with mud walls between them, a gate, a cot, a buffalo and hay. ' +
    'The peepal\'s nest and its two parrots add 10,000 for the last three steps. Seen from any one stop only a few of them are near; the checker adds every one, and twice over for the sun shadows. The lane is long (80 m) and closed on every side by houses, so there are many cheap ones (a few hundred triangles each) and so many draw calls; the thatched house, the dearest, is used only along the front rows.',
};

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Trees around us, as a walk down a village lane of packed earth, one tree at a time, each in its place in the lane: "Hello kids!" at the gate end under TREES, then MANGO, NEEM, BANYAN, COCONUT, BANANA and PEEPAL, then PLANT A TREE and SAVE TREES. ' +
    'At each stop the child stands with the tree ahead of them, its name in solid letters in the air with its Hindi on a card, and a village boy who walks the lane with them shows what the tree gives (treelife.js). ' +
    'Covers the sheet\'s Nursery EVS "Trees around us" and the trees half of UKG EVS "Save water, save trees". ' +
    'Words, layout and the place all come from tools/build/trees.js; where everything stands is app/src/builders/tree-plan.js.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
