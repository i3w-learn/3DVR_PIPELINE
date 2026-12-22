#!/usr/bin/env node
/**
 * Lay the save-water lesson out in the courtyard of a town house.
 *
 *   node tools/build/savewater.js     writes app/stages/nalchowk.json
 *                                     and app/lessons/evs-lkg-save-water.json
 *
 * What we use water for, how not to waste it, and keeping home clean, each
 * one somebody DOING it in the inner courtyard of a town house (नल चौक): the
 * floor red oxide, the walls a pale ochre with a red dado, open to the sky.
 * A girl fills a glass at the tap and drinks; her mother pours water from a
 * lota into the pot on the stove; the girl pours mugs of water over her head;
 * her mother scrubs and wrings a cloth at the tub; the girl waters a plant
 * from a can; the tap is left running and the bucket spills over, and she
 * shuts it; the tap drips, and her mother tightens it; a pipe gushes into
 * the corner, is shut off, and the plant is watered with a mug from a bucket;
 * peel goes in the green dustbin and paper in the blue; and they wave.
 *
 * Covers three topics of the pre-primary sheet: LKG EVS "Uses of water",
 * UKG EVS "Save water, save trees" (the water half), and Nursery EVS
 * "Keeping my surroundings clean".
 *
 * The life, and the courtyard's walls, washing place, kitchen platform and
 * bins, are app/src/builders/savewaterlife.js. Where everything stands is
 * `waterPlan` in app/src/builders/savewater-plan.js. The name of each step
 * hangs in the air over its scene, in solid letters with its Hindi on a card.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (evs-lkg-save-water-s04.mp3): adding or moving a step means recording again
 * from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, WATER_COLOURS, waterPlan } from '../../app/src/builders/savewater-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-save-water';
const STAGE = 'nalchowk';
const plan = waterPlan();
const { yard, kitchen, plants, stool, tub } = plan;

/** The steps, in order, one for each act in savewater-plan.js. `where` is which scene the name hangs over. */
const STEPS = [
  {
    act: 'hello', where: 'middle', word: 'WATER', hindi: 'पानी', colour: WATER_COLOURS.title, length: 8000,
    say: { en: 'Hello kids! Water is very precious. Let us see how we use it.', hi: 'नमस्ते बच्चो! पानी बहुत कीमती है। चलो देखें, हम पानी का उपयोग कैसे करते हैं।' },
  },
  {
    act: 'drink', where: 'tap', word: 'DRINK', hindi: 'पीना', colour: WATER_COLOURS.drink, length: 8500,
    say: { en: 'We drink water when we are thirsty.', hi: 'प्यास लगने पर हम पानी पीते हैं।' },
  },
  {
    act: 'cook', where: 'kitchen', word: 'COOK', hindi: 'खाना पकाना', colour: WATER_COLOURS.cook, length: 8000,
    say: { en: 'We use water to cook our food.', hi: 'हम पानी से खाना पकाते हैं।' },
  },
  {
    act: 'bathe', where: 'tap', word: 'BATHE', hindi: 'नहाना', colour: WATER_COLOURS.bathe, length: 8500,
    say: { en: 'We use water to take a bath.', hi: 'हम पानी से नहाते हैं।' },
  },
  {
    act: 'wash', where: 'middle', word: 'WASH CLOTHES', hindi: 'कपड़े धोना', colour: WATER_COLOURS.wash, length: 9000,
    say: { en: 'We use water to wash our clothes.', hi: 'हम पानी से कपड़े धोते हैं।' },
  },
  {
    act: 'plants', where: 'plants', word: 'WATER PLANTS', hindi: 'पौधों को पानी', colour: WATER_COLOURS.plants, length: 8000,
    say: { en: 'We give water to the plants.', hi: 'हम पौधों को पानी देते हैं।' },
  },
  {
    act: 'close', where: 'tap', word: 'CLOSE THE TAP', hindi: 'नल बंद करो', colour: WATER_COLOURS.close, length: 8000,
    say: { en: 'The tap is running and the bucket is full. Close the tap!', hi: 'नल चल रहा है और बाल्टी भर गई है। नल बंद करो!' },
  },
  {
    act: 'drip', where: 'tap', word: 'FIX THE DRIP', hindi: 'टपकता नल ठीक करो', colour: WATER_COLOURS.drip, length: 9000,
    say: { en: 'Drip, drip, drip! A dripping tap wastes water. Get it fixed.', hi: 'टप, टप, टप! टपकता नल पानी बर्बाद करता है। उसे ठीक कराओ।' },
  },
  {
    act: 'bucket', where: 'plants', word: 'USE A BUCKET', hindi: 'बाल्टी और मग', colour: WATER_COLOURS.bucket, length: 9500,
    say: { en: 'A pipe wastes water. Use a bucket and a mug.', hi: 'पाइप से पानी बर्बाद होता है। बाल्टी और मग से पानी डालो।' },
  },
  {
    act: 'bins', where: 'bins', word: 'DUSTBIN', hindi: 'कूड़ेदान', colour: WATER_COLOURS.bins, length: 9000,
    say: { en: 'Keep our home clean. Peels go in the green dustbin, paper in the blue dustbin.', hi: 'घर को साफ़ रखो। छिलके हरे कूड़ेदान में, कागज़ नीले कूड़ेदान में।' },
  },
  {
    act: 'save', where: 'middle', word: 'SAVE WATER', hindi: 'पानी बचाओ', colour: WATER_COLOURS.save, length: 8000,
    say: { en: 'Save water and keep our home clean. Well done, kids!', hi: 'पानी बचाओ और घर को साफ़ रखो। शाबाश बच्चो!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in savewater-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const midX = (yard.left + yard.right) / 2, midZ = (yard.back + yard.front) / 2;
const props = [
  // The courtyard floor: red oxide, from wall to wall. A plain floor is what shows a shadow best.
  {
    build: 'path', position: at(midX, 0, midZ), contact: false, castShadow: false,
    params: { length: yard.front - yard.back + 0.6, width: yard.right - yard.left + 0.6, kerb: 0, surface: 'plaster', tint: '#b8664e', repeat: 9 },
  },
  { build: 'savewaterlife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },

  // Doors and windows in the walls: the house's rooms open on to the courtyard.
  { model: 'realdoor', position: at(-1.2, 0, yard.back + 0.12), contact: false },
  { model: 'realwindow', position: at(1.35, 1.15, yard.back + 0.04), contact: false },
  { model: 'realwindow', position: at(-1.9, 4.1, yard.back + 0.04), contact: false },
  { model: 'realwindow', position: at(0.3, 4.1, yard.back + 0.04), contact: false },
  { model: 'realwindow', position: at(2.4, 4.1, yard.back + 0.04), contact: false },
  { model: 'realdooropen', position: at(yard.right - 0.12, 0, -1.15), rotation: '0 -90 0', contact: false },
  { model: 'realwindow', position: at(yard.right - 0.04, 4.1, -3.6), rotation: '0 -90 0', contact: false },
  { model: 'realwindow', position: at(yard.right - 0.04, 4.1, -0.9), rotation: '0 -90 0', contact: false },
  { model: 'realwindow', position: at(yard.left + 0.04, 1.2, -1.0), rotation: '0 90 0', contact: false },
  { model: 'realdoor', position: at(yard.left + 0.12, 0, -5.3), rotation: '0 90 0', contact: false },
  // Behind the child: the door out to the lane, in the front wall.
  { model: 'realdoor', position: at(0.4, 0, yard.front - 0.12), rotation: '0 180 0', contact: false },

  // The clothes line across the back, the water tank on the roof of the low room, the earthen pot on the platform.
  { model: 'realwashline', position: at(0.35, 0, -5.95), rotation: '0 90 0', contact: false },
  { model: 'realwatertank', position: at(yard.left - 1.3, yard.low + 0.02, -4.6), contact: false },
  { model: 'realwashtub', position: at(tub.x, stool.high, tub.z), scale: '1.2 1.2 1.2', contact: false },
  { model: 'realmatka', position: at(3.12, kitchen.top, -4.42), scale: '0.75 0.75 0.75', contact: false },

  // The pots of plants by the left wall: the two watered in the lesson, and one more.
  { model: 'realgamla', position: at(plants[0].x, 0, plants[0].z), scale: '1.3 1.3 1.3', contact: false },
  { model: 'realgamla', position: at(plants[1].x, 0, plants[1].z), scale: '1.3 1.3 1.3', contact: false },
  { id: 'waterPlantA', model: 'realmarigold', position: at(plants[0].x, plants[0].high - 0.04, plants[0].z), scale: '0.75 0.75 0.75', contact: false },
  { id: 'waterPlantB', model: 'realmarigold', position: at(plants[1].x, plants[1].high - 0.04, plants[1].z), rotation: '0 70 0', scale: '0.7 0.7 0.7', contact: false },
  { model: 'realsnakeplant', position: '-3.6 0 -4.5', contact: false },
  { model: 'realbananaplant', position: '-3.4 0 -6.1', scale: '0.75 0.75 0.75', contact: false },

  // Over the walls: the town's flats, so the courtyard is closed by the town and not by green hills.
  { model: 'realflatsfive', position: '-2 0 -26', castShadow: false, contact: false },
  { model: 'realflatsnine', position: '16 0 -10', rotation: '0 -90 0', castShadow: false, contact: false },
  { model: 'realflatsfour', position: '-17 0 -6', rotation: '0 90 0', castShadow: false, contact: false },
  { model: 'realflatsfive', position: '2 0 22', rotation: '0 180 0', castShadow: false, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The inner courtyard of a town house (नल चौक), for the save-water lesson: a red-oxide floor, pale ochre walls with a red dado all round, open to the sky; ' +
    'the house two storeys high behind and on the right, one storey on the left (its roof carries the water tank), a yard wall with a wooden gate behind the child. ' +
    'On the left a tap on a brick post over a cement washing place, and pots of marigolds by the wall; on the right the kitchen platform with its stove; at the back a wash tub on a low stool under the clothes line; near the child on the right a green and a blue dustbin. ' +
    'No grass and no hills (Manas, 16 December 2026: too many lessons look out on the same green). ' +
    'The walls, the washing place, the platform, the bins and what happens on each step are `savewaterlife` (app/src/builders/savewaterlife.js); `acts` is what happens, in step order. Where everything stands is `waterPlan` in app/src/builders/savewater-plan.js. ' +
    'WRITTEN BY tools/build/savewater.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.34, turn: 20, _comment: 'Dimmed so the sun, not the sky, lights the courtyard: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '-8.5 15 6.5', color: '#fff3e0', intensity: 2.3,
    _comment: 'High and to the child\'s left, a little behind: over the low wall on the left, so it reaches the floor of the courtyard, and every person throws a clear dark shadow to the right and away.',
  },
  light: { sky: '#e6edf2', ground: '#b98a78', intensity: 0.28 },
  fog: { color: '#d6dfe4', near: 40, far: 140 },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: '-0.4 0 -3.4', contactLift: 0.015, _comment: 'A small box round the courtyard, so the shadows of the people and the things they hold are sharp.' },
  // A little back from where it was first (z 0): the pots by the left wall, and whoever waters them, were half off the side of a flat screen.
  start: { position: '0 1.1 0.7', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const BUDGET = {
  distinctProps: 14,
  why:
    'Fourteen different models stand in the courtyard (a door, an open door, a window, a wash tub, the clothes line, the water tank, an earthen pot, flower pots, marigolds, a snake plant, a banana plant and three kinds of flats over the walls) where a place is allowed four: ' +
    'a house is known by its doors, windows and the things kept in it, and with four it is a box. The heaviest is the clothes line at seven thousand triangles; the flats beyond the walls are a few hundred each. ' +
    'Not in the checker\'s sum, because they are built and not placed: the walls, the washing place, the kitchen platform, the bins, and the girl and her mother (about 6,000 and 8,000 triangles).',
};

const font = await loadFont();
const tables = await loadTables();
// The names a little bigger than savewater-plan.js has them: across the yard they were hard to read.
const sign = Object.fromEntries(Object.entries(plan.signs).map(([where, one]) => [where, signs(font, { ...one, word: { ...one.word, most: 0.48, widest: 2.9 }, hindi: { ...one.hindi, y: 1.92, height: 0.4 } })]));

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = sign[each.where](key, each.word, each.hindi, each.colour);
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id) });
}

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Water: what we use it for, how not to waste it, and keeping home clean (sheet topics LKG EVS "Uses of water", UKG EVS "Save water, save trees", Nursery EVS "Keeping my surroundings clean"), ' +
    'in the inner courtyard of a town house (app/stages/nalchowk.json), each one somebody DOING it. ' +
    '"Hello kids!": a girl and her mother wave. Then: she fills a glass at the tap and drinks it; her mother pours water from a lota into the pot on the stove, and it steams; ' +
    'the girl pours mugs of water from a bucket over her head; her mother scrubs a cloth in the tub, wrings it out and shakes it; the girl waters a pot of marigolds from a can; ' +
    'the tap is running and the bucket spills over, and she hurries to shut it; the tap drips into the bucket, and her mother tightens it with a spanner; ' +
    'a green pipe gushes into the corner under a red cross, her mother shuts it off, and the girl waters the marigolds from a bucket with a mug, under a green tick; ' +
    'she drops a banana peel into the green dustbin and a ball of paper into the blue one; and they wave. ' +
    'The name of each step hangs over its scene in solid letters, with its Hindi on a card under it. ' +
    `What happens on each step is \`acts\` in app/stages/${STAGE}.json ("${ACTS.join(' ')}"); it is app/src/builders/savewaterlife.js. ` +
    'Words, layout and the place all come from tools/build/savewater.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
