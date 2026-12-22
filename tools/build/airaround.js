#!/usr/bin/env node
/**
 * Lay the air-around-us lesson out at the salt pans by a creek.
 *
 *   node tools/build/airaround.js   writes app/stages/namakkhet.json
 *                                   and app/lessons/evs-ukg-air-around-us.json
 *
 * Air cannot be seen, so the lesson shows what it DOES, one thing at a time,
 * at a windy place on the coast (नमक के खेत, the salt pans): the wind fills a
 * wind sock; a boy's kite climbs on its string; a girl's pinwheel spins; the
 * clothes on the line blow out and flap; leaves fly off a neem and tumble
 * across; three windmills turn on the far shore; a sailing boat crosses the
 * creek; the girl blows up a balloon, bigger and bigger; and the two children
 * breathe in, and out.
 *
 * The wind and all it moves are app/src/builders/airlife.js. Where everything
 * stands is `airPlan` in app/src/builders/air-plan.js. The sailing boat is a
 * model with a path of its own, here. The name of each thing hangs in the air
 * in solid letters with its Hindi on a card under it.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (evs-ukg-air-around-us-s04.mp3): adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, AIR_COLOURS, airPlan } from '../../app/src/builders/air-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-air-around-us';
const STAGE = 'namakkhet';
const plan = airPlan();

/**
 * The steps, in order, one for each act in air-plan.js. `where` is which
 * part of the air the name hangs in; `word` and `hindi` are the name.
 */
const STEPS = [
  {
    act: 'hello', where: 'middle', word: 'AIR', hindi: 'हवा', colour: AIR_COLOURS.title, length: 7500,
    say: { en: 'Hello kids! Can you feel the breeze? Today we will learn about the air around us.', hi: 'नमस्ते बच्चो! क्या तुम्हें हवा महसूस हो रही है? आज हम अपने आसपास की हवा के बारे में सीखेंगे।' },
  },
  {
    act: 'wind', where: 'sock', word: 'WIND', hindi: 'बहती हवा', colour: AIR_COLOURS.wind, length: 10000,
    say: { en: 'We cannot see air, but we can feel it. Moving air is called wind. Look, the wind fills the wind sock!', hi: 'हवा हमें दिखती नहीं, पर हम उसे महसूस कर सकते हैं। बहती हुई हवा को पवन कहते हैं। देखो, हवा ने कपड़े की इस नली को भर दिया!' },
  },
  {
    act: 'kite', where: 'left', word: 'KITE', hindi: 'पतंग', colour: AIR_COLOURS.kite, length: 8500,
    say: { en: 'The wind lifts the kite up, up, high in the sky!', hi: 'हवा पतंग को ऊपर, ऊपर, आसमान में ऊँचा उठाती है!' },
  },
  {
    act: 'pinwheel', where: 'sock', word: 'PINWHEEL', hindi: 'फिरकी', colour: AIR_COLOURS.pinwheel, length: 8000,
    say: { en: 'The wind turns the pinwheel round and round.', hi: 'हवा फिरकी को गोल-गोल घुमाती है।' },
  },
  {
    act: 'clothes', where: 'middle', word: 'CLOTHES', hindi: 'कपड़े', colour: AIR_COLOURS.clothes, length: 8500,
    say: { en: 'The wind flaps the wet clothes on the line, and helps them dry.', hi: 'हवा रस्सी पर टँगे गीले कपड़ों को लहराती है और उन्हें सुखाती है।' },
  },
  {
    act: 'leaves', where: 'middle', word: 'LEAVES', hindi: 'पत्ते', colour: AIR_COLOURS.leaves, length: 8000,
    say: { en: 'Whoosh! The wind blows the leaves. See them fly and dance!', hi: 'सर्र! हवा पत्तों को उड़ाती है। देखो, वे उड़ते और नाचते हैं!' },
  },
  {
    act: 'windmill', where: 'low', word: 'WINDMILL', hindi: 'पवनचक्की', colour: AIR_COLOURS.windmill, length: 9500,
    say: { en: 'Far away, the strong wind turns the big windmills. They make electricity for us.', hi: 'दूर, तेज़ हवा बड़ी पवनचक्कियों को घुमाती है। वे हमारे लिए बिजली बनाती हैं।' },
  },
  {
    act: 'sailboat', where: 'middle', word: 'SAILBOAT', hindi: 'पाल वाली नाव', colour: AIR_COLOURS.sailboat, length: 9000,
    say: { en: 'The wind pushes the sail, and the boat moves on the water.', hi: 'हवा पाल को धकेलती है, और नाव पानी पर चलती है।' },
  },
  {
    act: 'balloon', where: 'left', word: 'BALLOON', hindi: 'गुब्बारा', colour: AIR_COLOURS.balloon, length: 10000,
    say: { en: 'We blow air into a balloon. Look, it gets bigger and bigger!', hi: 'हम गुब्बारे में हवा भरते हैं। देखो, यह बड़ा और बड़ा होता जा रहा है!' },
  },
  {
    act: 'breathe', where: 'sky', word: 'BREATHE', hindi: 'साँस', colour: AIR_COLOURS.breathe, length: 10500,
    say: { en: 'We breathe air in, and breathe air out. We need air to live!', hi: 'हम साँस में हवा अंदर लेते हैं, और बाहर छोड़ते हैं। जीने के लिए हमें हवा चाहिए!' },
  },
  {
    act: 'bye', where: 'middle', word: 'AIR', hindi: 'हवा', colour: AIR_COLOURS.title, length: 9000,
    say: { en: 'We cannot see air, but it is all around us. Air is everywhere!', hi: 'हवा दिखती नहीं, पर वह हमारे चारों ओर है। हवा हर जगह है!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in air-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const model = (id, x, z, turn = 0, scale = 1, more = {}) => ({
  model: id, position: at(x, 0, z), rotation: `0 ${turn} 0`, contact: false,
  ...(scale !== 1 ? { scale: at(scale, scale, scale) } : {}),
  ...more,
});
const quiet = { castShadow: false };

const props = [
  { build: 'airlife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },

  // The creek beyond the salt pans, out to the far shore where the windmills stand.
  {
    build: 'waterbody', position: at(0, 0, plan.creek.z), contact: false, castShadow: false,
    params: { shape: 'river', length: 300, width: plan.creek.wide, color: '#3f7f8c', flow: 0.05, mud: '#8a7c64', swell: 0.06 },
  },

  // The neem the leaves blow off, on the left behind the wind sock.
  model('realneem', plan.tree.x, plan.tree.z, 20, plan.tree.tall / 8),
  // Salt workers' huts and palms down both sides, and behind the child.
  model('realthatchhouse', -10.5, -3.5, 80),
  model('realmudhouse', 11.5, -2.0, -95, 0.8),
  model('realthatchhouse', -6.5, 8.5, 170),
  model('realmudhouse', 6.0, 9.5, 185, 0.8),
  model('realpalm', -8.6, 2.8, 10, 1.0),
  model('realpalm', 9.0, -6.5, 60, 1.1),
  model('realpalm', 3.2, 12.0, 120, 0.95),
  model('realpalm', -12.5, -12.0, 200, 1.05),
  // A charpai and baskets by the hut on the right; a rowing boat pulled up on the creek's near bank.
  model('realcharpai', 7.6, -2.6, -70),
  model('realboat', -8.5, -19.0, 75, 1, quiet),
  // The far shore: palms along it, the windmills (airlife) beyond.
  model('realpalmfar', -40, -66, 0, 1, quiet),
  model('realpalmfar', -18, -68, 40, 1.1, quiet),
  model('realpalmfar', 9, -67, 80, 0.95, quiet),
  model('realpalmfar', 32, -65, 120, 1.05, quiet),
];

const stage = {
  id: STAGE,
  _comment:
    'Salt pans by a creek on a windy coast (नमक के खेत): the place the air-around-us lesson is taught in. ' +
    'The child stands on sand; in front, a grid of salt pans (some still water, some dried white) between earth bunds, with heaps of raked salt; beyond them a creek, and on its far shore palms and three windmills. ' +
    'Near on the left, a wind sock on a pole and a neem tree; near on the right, a washing line with clothes on it; salt workers\' huts and palms round about. ' +
    'The wind blows from the child\'s left to the right, all the time: the clothes, the wind sock, the leaves and the windmills, and the children with a kite, a pinwheel and a balloon, are `airlife` (app/src/builders/airlife.js); `acts` is what happens, in step order. Where everything stands is `airPlan` in app/src/builders/air-plan.js. ' +
    'WRITTEN BY tools/build/airaround.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.85, turn: 0 },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40 },
  sun: {
    position: '11 8 12', color: '#fff0d6', intensity: 2.35,
    _comment: 'Where the sky image has its sun: low, behind and to the child\'s right. Every child, pole, heap and cloth throws a clear dark shadow forward and to the left, across the pale sand and the white salt.',
  },
  light: { sky: '#d9e8f2', ground: '#d6c9ad', intensity: 0.26 },
  fog: { color: '#e4e6e2', near: 70, far: 240 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0 0 -4', contactLift: 0.02 },
  start: { position: '0 1.15 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const sailScale = plan.boat.tall / library.realsailboat.height;
const SAIL = 16; // seconds to cross
const boat = {
  id: 'sailboat', model: 'realsailboat', contact: false,
  position: at(plan.boat.from, 0, plan.boat.z),
  rotation: '0 90 0',
  scale: at(sailScale, sailScale, sailScale),
  perform: {
    bob: { high: 0.05, every: 2.2 },
    path: [
      { t: 0, at: [plan.boat.from, 0, plan.boat.z], yaw: 90 },
      { t: SAIL, at: [plan.boat.to, 0, plan.boat.z - 1.5], yaw: 95 },
    ],
  },
};

const BUDGET = {
  distinctProps: 9,
  why:
    'Eight different models stand round the salt pans (a neem, two kinds of hut, a palm and a far palm, a charpai and a rowing boat) where a place is allowed four: ' +
    'a salt pan with nothing on it is a white floor, and it is the huts, the palms and the boat that say people work here by the sea. All are light (the neem is the heaviest at 9,200 triangles). ' +
    'Not in the checker\'s sum, because they are built and not placed: the two children (about 6,000 triangles each), the pans, bunds and salt heaps, the poles, the clothes, the leaves, the windmills, the kite, the pinwheel and the balloon, together under 15,000.',
};

const font = await loadFont();
const tables = await loadTables();
// KITE and BALLOON hang in the open sky right of the wind sock: where air-plan.js has them, on the left, the sock flew across their letters.
plan.signs.left = { ...plan.signs.left, stand: { x: 0.15 } };
const sign = Object.fromEntries(Object.entries(plan.signs).map(([where, one]) => [where, signs(font, one)]));

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [boat];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = sign[each.where](key, each.word, each.hindi, each.colour);
  objects.push(...things);
  const show = things.map((thing) => thing.id);
  if (each.act === 'sailboat') show.push(boat.id);
  step(each.say, each.length, { show });
}

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Air around us, at salt pans by a creek on a windy coast (app/stages/namakkhet.json). Air cannot be seen, so each step shows what the wind DOES, blowing from the child\'s left to the right. ' +
    '"Hello kids!": a boy and a girl wave, and the clothes, the wind sock and the leaves are already blowing. ' +
    'WIND: still air, then a gust fills the limp wind sock and it stands out straight. KITE: the boy lets his kite go and it climbs on its string high over the salt pans, its tail streaming. ' +
    'PINWHEEL: the girl holds one up and the gust spins it fast. CLOTHES: the clothes on the line blow out and flap. LEAVES: a whirl of leaves off the neem tumbles across. ' +
    'WINDMILL: three windmills on the far shore turn faster. SAILBOAT: a sailing boat crosses the creek, left to right with the wind. ' +
    'BALLOON: the girl blows up a red balloon, puff by puff, bigger and bigger, then holds it up and it bobs. BREATHE: both children breathe in slowly (arms up) and out (a puff of breath from the mouth). ' +
    'Bye: the kite flies, the pinwheel spins and both wave. The name of each hangs in the air in solid letters, with its Hindi on a card under it. ' +
    `What happens on each step is \`acts\` in app/stages/${STAGE}.json ("${ACTS.join(' ')}"); it is app/src/builders/airlife.js. ` +
    'Words, layout and the place all come from tools/build/airaround.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
