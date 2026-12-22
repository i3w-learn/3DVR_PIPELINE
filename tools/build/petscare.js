#!/usr/bin/env node
/**
 * Make the pets lesson and its place: the sandy yard of a house by the
 * backwaters.
 *
 *   node tools/build/petscare.js     writes app/stages/petyard.json and
 *                                    app/lessons/gk-lkg-pets-care.json
 *
 * Sheet topic LKG G.K. "Pets and their care". "Hello kids!" first, a girl
 * and her dog waving. Then one pet a step, each doing what the voice says as
 * it is named, with its name in solid letters and in Hindi:
 *
 *   DOG     walks up across the yard and barks
 *   CAT     sits washing itself
 *   RABBIT  hops up and nibbles a carrot
 *   PARROT  flies in over the water and lands on the bird table
 *   FISH    goes round and round in its bowl
 *
 * then how we care for them, the girl doing each:
 *
 *   FOOD    she puts down the dog's bowl and it eats
 *   WATER   she pours fresh water into a bowl and the cat drinks
 *   CLEAN   she sweeps the dirt from in front of the kennel
 *   WALK    she walks the dog across the yard on its lead
 *   GENTLE  she strokes the dog's back softly
 *   VET     the dog goes up to the vet, a doctor for animals
 *
 * and last every pet together, the girl waving.
 *
 * The animals are real models, each given its part (app/src/behaviours/perform.js);
 * the girl, the bowls, the lead, the pour, the dirt and the fish bowl are
 * `petcarelife` (app/src/builders/petcarelife.js); where everything stands
 * is `petPlan` in app/src/builders/petcare-plan.js.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/. A clip is named after its step, so adding or moving
 * a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, PET_COLOURS, petPlan } from '../../app/src/builders/petcare-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ids, signs, thing } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'gk-lkg-pets-care';
const STAGE = 'petyard';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const plan = petPlan();
const C = PET_COLOURS;

/* ------------------------------------------------------------ the place -- */

const props = [
  // The backwater across the far end of the yard: a calm strip of water, the far bank lined with palms.
  { build: 'waterbody', position: '0 0 -24', castShadow: false, contact: false, params: { shape: 'river', length: 260, width: 18, color: '#3f6b5e', flow: 0.03, mud: '#8a7a58', rim: 0.3 } },
  { build: 'treeline', position: '0 0 0', castShadow: false, contact: false, params: { model: need('realpalmfar'), count: 16, inner: 36, outer: 52, arc: 150, facing: 0, height: 8, seed: 7 } },
  // Two country boats tied up on it, one each side of the middle.
  { model: need('realboat'), position: '-7.5 -0.25 -19', rotation: '0 75 0', contact: false, castShadow: false },
  { model: need('realboat'), position: '9 -0.25 -21', rotation: '0 -100 0', scale: '0.9 0.9 0.9', contact: false, castShadow: false },
  // The house, on the left, its veranda to the yard; the neighbour's on the right.
  { model: need('realverandahouse'), position: '-9.6 0 -5', rotation: '0 90 0' },
  { model: need('realoldhouse'), position: '12.5 0 -3', rotation: '0 -90 0' },
  // Coconut palms, near enough to throw their shadows across the sand.
  { model: need('realpalm'), position: '-4.6 0 -10', rotation: '0 20 0' },
  { model: need('realpalm'), position: '5.8 0 -11.5', rotation: '0 140 0', scale: '1.1 1.1 1.1' },
  { model: need('realpalm'), position: '-5.2 0 2.6', rotation: '0 250 0', scale: '0.95 0.95 0.95' },
  { model: need('realpalm'), position: '6.4 0 3.4', rotation: '0 80 0' },
  // The yard wall behind the child, with the village's thatched houses beyond it.
  { model: need('realyardwall'), position: '-6.26 0 6', rotation: '0 180 0' },
  { model: need('realyardwall'), position: '0 0 6', rotation: '0 180 0' },
  { model: need('realyardwall'), position: '6.26 0 6', rotation: '0 180 0' },
  { model: need('realthatchhouse'), position: '-6 0 13', rotation: '0 170 0' },
  { model: need('realthatchhouse'), position: '6.5 0 14', rotation: '0 200 0' },
  // The yard's side walls, from the houses back to the wall behind, and the village on past them.
  { model: need('realyardwall'), position: '-7.1 0 2.9', rotation: '0 90 0' },
  { model: need('realyardwall'), position: '7.4 0 2.9', rotation: '0 -90 0' },
  { model: need('realthatchhouse'), position: '-14 0 2', rotation: '0 100 0' },
  { model: need('realthatchhouse'), position: '14 0 8', rotation: '0 -110 0' },
  { model: need('realbananaplant'), position: '-6.2 0 -0.6', rotation: '0 40 0', scale: '0.8 0.8 0.8' },
  // The dog's kennel, a bird table, and pots by the house.
  { model: need('realkennel'), position: at(plan.kennel.x, 0, plan.kennel.z), rotation: `0 ${plan.kennel.turn} 0`, scale: '0.85 0.85 0.85' },
  { model: need('realbirdtable'), position: at(plan.birdtable.x, 0, plan.birdtable.z), rotation: '0 -20 0' },
  { model: need('realpottedplant'), position: '-4.3 0 -2.4', scale: '0.8 0.8 0.8' },
  { model: need('realpottedplant'), position: '-4.5 0 -6.2', rotation: '0 70 0', scale: '0.7 0.7 0.7' },
  { build: 'petcarelife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The sandy yard of a house by the backwaters, for the pets lesson. The child stands on the sand; ahead the yard runs down to a calm strip of water with two country boats on it and coconut palms on the far bank; ' +
    'the house with its veranda on the left, a neighbour\'s old house on the right, the yard wall behind with thatched village houses beyond it. A dog kennel, a bird table, potted plants and four palms near enough to throw shadows. ' +
    'Sand and water, no green lawn and no hills (Manas, 16 December 2026). The sun is low on the child\'s left and behind, so every animal has a clear shadow. ' +
    'The girl and what she does on each step are `petcarelife` (app/src/builders/petcarelife.js); where everything stands is `petPlan` in app/src/builders/petcare-plan.js. ' +
    'WRITTEN BY tools/build/petscare.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.45, turn: -30, _comment: 'Dimmed so the sun, not the sky, lights the yard: that is what makes a shadow dark.' },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40 },
  sun: { position: '-10 11 6', color: '#fff2dc', intensity: 2.3, _comment: 'Low on the child\'s left and a little behind: the animals throw clear shadows to the right and away.' },
  light: { sky: '#d9e8f0', ground: '#d8c9a2', intensity: 0.28 },
  fog: { color: '#e2e5e0', near: 50, far: 170 },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: '0 0 -3.8', contactLift: 0.015, _comment: 'A small box round the middle of the yard, so a cat\'s shadow is sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ---------------------------------------------------- the animals' parts -- */

/** A dog, a cat or a rabbit: walking (its own clip) and standing still (the first moment of it). */
const DOG = { walk: { clip: 'Animation', speed: 1.3 }, stand: { clip: 'Animation', from: 0, to: 0 } };
const RABBIT = {
  hop: { clip: 'Rabbit|jackrabbit_walk_fwd_01', speed: 1.4 },
  eat: { clip: 'Rabbit|jackrabbit_idle_eating' },
  sit: { clip: 'Rabbit|jackrabbit_idle_03' },
};
const PARROT = {
  fly: { clip: 'Land', from: 0.73, to: 1.46, speed: 2.1, back: true },
  fold: { clip: 'Land', from: 1.46, to: 2.35, speed: 1.5, once: true },
  sit: { clip: 'Land', from: 2.4, to: 2.9, speed: 0.4, back: true },
};

/** Sizes, in metres tall: a little over life, so each reads from the child's place. */
const TALL = { dog: 0.82, cat: 0.56, rabbit: 0.76, parrot: 0.5, fish: 0.12, doctor: 1.7, carrot: 0.3 };

/** Models whose own front is not +z: degrees to add to every way they are turned. */
const FLIP = {};

/** An animal of the lesson, where it starts, and its part. */
function animal(id, model, tall, start, perform, more = {}) {
  if (FLIP[model]) perform = { ...perform, path: perform.path.map((p) => (p.yaw === undefined ? p : { ...p, yaw: p.yaw + FLIP[model] })) };
  const one = thing(library, id, need(model), { x: start[0], y: start[1], z: start[2] }, tall, 0, { contact: false, arrive: 'fade', ...more });
  return { ...one, perform };
}

/** Walk from one place to another between two seconds, then stand facing a way. */
function walkTo(from, to, t0, t1, face, still = 'stand', go = 'walk') {
  return {
    play: [{ t: 0, move: still }, { t: t0, move: go, fade: 0.2 }, { t: t1, move: still, fade: 0.3 }],
    path: [
      { t: 0, at: from, yaw: Math.atan2(to[0] - from[0], to[2] - from[2]) * 180 / Math.PI, stop: true },
      { t: t0, at: from, yaw: Math.atan2(to[0] - from[0], to[2] - from[2]) * 180 / Math.PI, stop: true },
      { t: t1, at: to, yaw: Math.atan2(to[0] - from[0], to[2] - from[2]) * 180 / Math.PI, stop: true },
      { t: t1 + 0.8, at: to, yaw: face, stop: true },
    ],
  };
}

/** Standing still in one place, facing a way. */
const standing = (where, yaw, move = 'stand') => ({ play: [{ t: 0, move }], path: [{ t: 0, at: where, yaw, stop: true }, { t: 1, at: where, yaw, stop: true }] });

const { foodBowl, waterBowl, gentleDog, vet, bowl, birdtable } = plan;
const PERCH = [birdtable.x + 0.03, 0.62, birdtable.z + 0.1];

const THINGS = {
  helloDog: animal('helloDog', 'realdog', TALL.dog, [-0.55, 0, -3.2], { moves: DOG, ...standing([-0.55, 0, -3.2], 25) }),
  dog: animal('dog', 'realdog', TALL.dog, [-2.8, 0, -5.8], { moves: DOG, calls: 4.6, ...walkTo([-2.8, 0, -5.8], [-0.2, 0, -3.3], 0.3, 3.3, 10) }, { sound: 'dog.mp3' }),
  // The cat's own clip is a cat sitting and washing, not walking: it is there, doing that, as it is named.
  cat: thing(library, 'cat', need('realcat'), { x: 0.2, z: -2.8 }, TALL.cat, -10, { contact: false, arrive: 'fade', clip: 'Take 001', sound: 'cat.mp3' }),
  rabbit: animal('rabbit', 'realrabbit', TALL.rabbit, [-1.9, 0, -4.8], {
    moves: RABBIT,
    play: [{ t: 0, move: 'sit' }, { t: 0.3, move: 'hop', fade: 0.2 }, { t: 2.8, move: 'sit', fade: 0.3 }, { t: 3.4, move: 'eat', fade: 0.3 }],
    path: [
      { t: 0, at: [-1.9, 0, -4.8], stop: true, yaw: 45 },
      { t: 0.3, at: [-1.9, 0, -4.8], stop: true, yaw: 45 },
      { t: 2.8, at: [-0.15, 0, -2.9], stop: true, yaw: 45 },
      { t: 3.4, at: [-0.15, 0, -2.9], stop: true, yaw: 60 },
    ],
  }),
  carrot: { id: 'carrot', model: need('realcarrot2'), position: at(0.14, 0.03, -2.74), rotation: '90 0 -30', scale: at(TALL.carrot / library.realcarrot2.height, TALL.carrot / library.realcarrot2.height, TALL.carrot / library.realcarrot2.height), contact: false, arrive: 'pop' },
  parrot: animal('parrot', 'realparrot', TALL.parrot, [7, 4, -10], {
    moves: PARROT, bank: 0.5, calls: 4.6,
    play: [{ t: 0, move: 'fly' }, { t: 3.2, move: 'fold', fade: 0.15 }, { t: 3.75, move: 'sit', fade: 0.2 }],
    path: [
      { t: 0, at: [7, 4, -10] },
      { t: 1.6, at: [4.6, 2.6, -7.4] },
      { t: 3.2, at: PERCH, yaw: -30, stop: true },
      { t: 6, at: PERCH, yaw: -10, stop: true },
    ],
  }, { sound: 'parrot.mp3' }),
  fish: fishIn('fish', bowl.fish),
  foodDog: animal('foodDog', 'realdog', TALL.dog, [-2.9, 0, -4.6], {
    moves: DOG,
    play: [{ t: 0, move: 'stand' }, { t: 3.9, move: 'walk', fade: 0.2 }, { t: 6.3, move: 'stand', fade: 0.3 }],
    path: [
      { t: 0, at: [-2.9, 0, -4.6], yaw: 60, stop: true },
      { t: 3.9, at: [-2.9, 0, -4.6], yaw: 60, stop: true },
      { t: 6.3, at: [foodBowl.x - 0.74, 0, foodBowl.z - 0.05], yaw: 88, stop: true },
      // Head down to the bowl, and eating: little nods.
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ t: 6.8 + i * 0.45, at: [foodBowl.x - 0.74, 0, foodBowl.z - 0.05], yaw: 88, pitch: i % 2 ? 9 : 15, stop: true })),
    ],
  }),
  waterCat: thing(library, 'waterCat', need('realcat'), { x: waterBowl.x - 0.62, z: waterBowl.z - 0.1 }, TALL.cat, 80, { contact: false, arrive: 'fade', clip: 'Take 001' }),
  bucket: { id: 'bucket', model: need('realbucket'), position: at(1.05, 0, -3.3), scale: '1.3 1.3 1.3', contact: false },
  mop: { id: 'mop', model: need('realmop'), position: at(-1.0, 0, -3.9), contact: false },
  cleanDog: animal('cleanDog', 'realdog', TALL.dog, [-0.4, 0, -5.4], { moves: DOG, ...standing([-0.4, 0, -5.4], -60) }),
  walkDog: animal('walkDog', 'realdog', TALL.dog, [plan.spots.walk.from.x + 0.25, 0, plan.spots.walk.from.z + plan.walk.dogOffset], {
    moves: DOG,
    play: [{ t: 0, move: 'stand' }, { t: plan.walk.from, move: 'walk', fade: 0.2 }, { t: walkEnd(), move: 'stand', fade: 0.3 }],
    path: [
      { t: 0, at: [plan.spots.walk.from.x + 0.25, 0, plan.spots.walk.from.z + plan.walk.dogOffset], yaw: 90, stop: true },
      { t: plan.walk.from, at: [plan.spots.walk.from.x + 0.25, 0, plan.spots.walk.from.z + plan.walk.dogOffset], yaw: 90, stop: true },
      { t: walkEnd(), at: [plan.spots.walk.to.x + 0.25, 0, plan.spots.walk.to.z + plan.walk.dogOffset], yaw: 90, stop: true },
    ],
  }),
  gentleDog: animal('gentleDog', 'realdog', TALL.dog, [gentleDog.x, 0, gentleDog.z], { moves: DOG, calls: 6.5, ...standing([gentleDog.x, 0, gentleDog.z], gentleDog.yaw) }, { sound: 'dog.mp3' }),
  doctor: thing(library, 'doctor', need('realdoctor'), { x: vet.x, z: vet.z }, TALL.doctor, vet.yaw, { contact: false, arrive: 'fade' }),
  vetDog: animal('vetDog', 'realdog', TALL.dog, [-2.6, 0, -3.4], { moves: DOG, ...walkTo([-2.6, 0, -3.4], [vet.dog.x, 0, vet.dog.z], 0.6, 3.6, 70) }),
  byeDog: animal('byeDog', 'realdog', TALL.dog, [-1.25, 0, -3.3], { moves: DOG, ...standing([-1.25, 0, -3.3], 30) }),
  byeCat: thing(library, 'byeCat', need('realcat'), { x: 0.45, z: -2.85 }, TALL.cat, -15, { contact: false, arrive: 'fade', clip: 'Take 001' }),
  byeRabbit: animal('byeRabbit', 'realrabbit', TALL.rabbit, [2.0, 0, -3.3], { moves: RABBIT, ...standing([2.0, 0, -3.3], -40, 'eat') }),
  byeParrot: animal('byeParrot', 'realparrot', TALL.parrot, PERCH, { moves: PARROT, ...standing(PERCH, -10, 'sit') }),
  byeFish: fishIn('byeFish', bowl.bye),
};

/** When the walk ends: the girl's path at her pace. */
function walkEnd() {
  const { from, to } = plan.spots.walk;
  return Number(n3(plan.walk.from + Math.hypot(to.x - from.x, to.z - from.z) / plan.walk.pace));
}

/** A clownfish going round and round in the bowl at a place. */
function fishIn(id, where) {
  const mid = bowl.stool + bowl.radius * 0.96 - 0.02;
  const r = bowl.radius * 0.45;
  const path = [];
  for (let i = 0; i <= 12; i += 1) {
    const turn = (i / 12) * Math.PI * 2;
    path.push({ t: Number(n3(i * 0.5)), at: [Number(n3(where.x + Math.sin(turn) * r)), Number(n3(mid + 0.015 * Math.sin(turn * 2))), Number(n3(where.z + Math.cos(turn) * r))] });
  }
  return animal(id, 'realclownfish', TALL.fish, path[0].at, {
    bank: 0.4, loop: [0, 6], moves: { swim: { clip: 'swim cycle', speed: 1.5 } }, play: [{ t: 0, move: 'swim' }], path,
  });
}

/* ------------------------------------------------------------ the steps -- */

const STEPS = [
  {
    act: 'hello', word: 'PETS', hindi: 'पालतू जानवर', colour: C.title, length: 7500, things: ['helloDog'],
    say: { en: 'Hello kids! Today we will meet some pets. A pet is an animal that lives with us at home.', hi: 'नमस्ते बच्चो! आज हम पालतू जानवरों से मिलेंगे। पालतू जानवर हमारे साथ घर में रहते हैं।' },
  },
  {
    act: 'dog', word: 'DOG', hindi: 'कुत्ता', colour: C.dog, length: 7500, things: ['dog'],
    say: { en: 'This is a dog. A dog is a good friend. Woof, woof!', hi: 'यह कुत्ता है। कुत्ता अच्छा दोस्त होता है। भौं, भौं!' },
  },
  {
    act: 'cat', word: 'CAT', hindi: 'बिल्ली', colour: C.cat, length: 7000, things: ['cat'],
    say: { en: 'This is a cat. The cat says meow.', hi: 'यह बिल्ली है। बिल्ली म्याऊँ करती है।' },
  },
  {
    act: 'rabbit', word: 'RABBIT', hindi: 'खरगोश', colour: C.rabbit, length: 8000, things: ['rabbit', 'carrot'],
    say: { en: 'This is a rabbit. A rabbit hops, and it loves carrots.', hi: 'यह खरगोश है। खरगोश फुदकता है, और उसे गाजर बहुत पसंद है।' },
  },
  {
    act: 'parrot', word: 'PARROT', hindi: 'तोता', colour: C.parrot, length: 7500, things: ['parrot'],
    say: { en: 'This is a parrot. A parrot can fly, and it can talk!', hi: 'यह तोता है। तोता उड़ सकता है, और बोल भी सकता है!' },
  },
  {
    act: 'fish', word: 'FISH', hindi: 'मछली', colour: C.fish, length: 7000, things: ['fish'],
    say: { en: 'This is a fish. It lives in water, in a fish bowl.', hi: 'यह मछली है। यह पानी में, मछली के बर्तन में रहती है।' },
  },
  {
    act: 'food', word: 'FOOD', hindi: 'खाना', colour: C.food, length: 10000, things: ['foodDog'],
    say: { en: 'Pets need food. Give your pet its food every day.', hi: 'पालतू जानवरों को खाना चाहिए। अपने पालतू को रोज़ खाना दो।' },
  },
  {
    act: 'water', word: 'WATER', hindi: 'पानी', colour: C.water, length: 10000, things: ['bucket', 'waterCat'],
    say: { en: 'Give your pet fresh, clean water to drink.', hi: 'अपने पालतू को पीने के लिए ताज़ा, साफ़ पानी दो।' },
  },
  {
    act: 'clean', word: 'CLEAN', hindi: 'सफ़ाई', colour: C.clean, length: 9000, things: ['mop', 'cleanDog'],
    say: { en: 'Keep your pet\'s home clean.', hi: 'अपने पालतू का घर साफ़ रखो।' },
  },
  {
    act: 'walk', word: 'WALK', hindi: 'सैर', colour: C.walk, length: 10500, things: ['walkDog'],
    say: { en: 'Take your dog for a walk every day.', hi: 'अपने कुत्ते को रोज़ सैर पर ले जाओ।' },
  },
  {
    act: 'gentle', word: 'GENTLE', hindi: 'प्यार से', colour: C.gentle, length: 8500, things: ['gentleDog'],
    say: { en: 'Be gentle. Pat your pet softly.', hi: 'प्यार से रहो। अपने पालतू को धीरे से सहलाओ।' },
  },
  {
    act: 'vet', word: 'VET', hindi: 'पशु डॉक्टर', colour: C.vet, length: 9000, things: ['doctor', 'vetDog'],
    say: { en: 'When a pet is sick, we take it to the vet. A vet is a doctor for animals.', hi: 'जब पालतू बीमार हो, तो हम उसे पशु डॉक्टर के पास ले जाते हैं।' },
  },
  {
    act: 'bye', word: 'PETS', hindi: 'पालतू जानवर', colour: C.title, length: 8500, things: ['byeDog', 'byeCat', 'byeRabbit', 'byeParrot', 'byeFish'],
    say: { en: 'Love your pets, and take good care of them!', hi: 'अपने पालतू जानवरों से प्यार करो, और उनका अच्छे से ध्यान रखो!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in petcare-plan.js are not in the same order.');

const font = await loadFont();
const tables = await loadTables();
// The small ones (the cat, the rabbit and its carrot) sit a step nearer the child than the dog does, and the Hindi card is bigger than petcare-plan.js has it: all three were too small to make out.
const sign = signs(font, { ...plan.sign, hindi: { y: 1.92, height: 0.66 } });
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = Object.values(THINGS);
for (const each of STEPS) {
  const key = each.word === 'PETS' ? 'Title' : each.act[0].toUpperCase() + each.act.slice(1);
  const names = sign(key, each.word, each.hindi, each.colour);
  for (const one of names) if (!objects.some((o) => o.id === one.id)) objects.push(one);
  step(each.say, each.length, { show: [...ids(names), ...each.things] });
}

const BUDGET = {
  triangles: 330000,
  drawCalls: 130,
  distinctProps: 13,
  why:
    'A yard by the backwaters is known by its things: the house, the neighbour\'s house, the thatched houses behind the wall and the wall itself, palms, boats, a kennel, a bird table and pots, ' +
    'twelve kinds where a place is allowed four; the far ones throw no shadow. ' +
    'The lesson places the dog eight times, the cat three, the rabbit and the parrot twice, but each step shows one animal (the last step five), and the checker adds them all at once and doubles them for shadows, so the total is raised to 330,000. ' +
    'Not in the sum, because built and not placed: the girl (about 6,000 triangles), the bowls, the lead, the dirt and the fish bowl.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Pets and their care, in the sandy yard of a house by the backwaters. "Hello kids!" first, under PETS, a girl and her dog. ' +
    'Then one pet a step, each doing what is said: DOG walks up and barks, CAT sits washing itself, RABBIT hops up to a carrot and nibbles, PARROT flies in and lands on the bird table, FISH goes round in its bowl. ' +
    'Then the care, the girl doing each: FOOD (she puts the bowl down, the dog eats), WATER (she pours, the cat waits by the bowl), CLEAN (she sweeps in front of the kennel), WALK (the dog on its lead across the yard), GENTLE (she strokes its back), VET (the dog goes up to the doctor for animals). ' +
    'Last, every pet together and the girl waving. Sheet topic LKG G.K. "Pets and their care". ' +
    `What the girl does on each step is \`acts\` ("${ACTS.join(' ')}"). Words, layout and the place come from tools/build/petscare.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
