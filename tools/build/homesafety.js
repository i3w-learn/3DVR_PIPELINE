#!/usr/bin/env node
/**
 * Lay the "safe and unsafe at home" lesson out in one warm corner of a home.
 *
 *   node tools/build/homesafety.js     rewrites app/stages/safehome.json
 *                                      and app/lessons/evs-lkg-home-safety.json
 *
 * A cream wall three metres ahead of the child with one window in it, a
 * wooden floor, and a boy their own size, his mummy and his teddy (in a
 * little yellow helmet). "Hello kids!", then one danger a step. Only the
 * furniture changes, and nothing is ever covered by a sign: the thing is
 * big and in front and warns in its own way (heat, one small flash, a
 * glint, a warm light behind it), the boy comes in with his hands behind
 * his back and keeps them there, stops well short, steps back and shakes
 * his head, and then the grown-up does what a grown-up does, and they smile:
 *
 *   HOT IRON   mummy irons; waves of heat rise from the iron
 *   SOCKET     near the wall: a plug point, one small flash; he goes back to
 *              his teddy
 *   KNIFE      big on a blue cloth tipped up on the low table, glinting;
 *              mummy slices a tomato, head down, and lays the knife down
 *   SCISSORS   on the same cloth; mummy puts them in the pot on the high shelf
 *   MEDICINE   a bottle and a wrapped sweet; mummy holds one small spoonful
 *              to his lips
 *   BALCONY    the teddy wobbles on a chair by the railing, the town far
 *              below; mummy pulls the chair away; he looks out, feet down
 *   WET FLOOR  he comes running, stops, and goes round the shining floor in
 *              tiny slow steps
 *
 * The sheet asked for these two topics: Nursery EVS "Safe and unsafe things at
 * home" and LKG EVS "Safety at home". The kitchen's own dangers (the stove)
 * are left to the kitchen lesson; this is the rest of the home.
 *
 * The people and everything hand-made (the window, the table and its blue
 * cloth, the tomato, the shelf, the sweet and the spoon, the plug point, the
 * railing and the town, the wet shine, the smiles and the lights) are
 * app/src/builders/safetylife.js; where everything stands is safetyPlan in
 * app/src/builders/safety-plan.js, which this reads too. The lesson's words
 * are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, SAFETY_COLOUR, safetyPlan } from '../../app/src/builders/safety-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-lkg-home-safety';
const STAGE = 'safehome';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };

const plan = safetyPlan();
const { room, ironing, board, blade, bottle, balcony, wet, teddy } = plan;
/** The room's floor is a hair above the ground. */
const FLOOR = 0.01;

/**
 * The steps. `act` is what happens (a method of safetylife.js); `things` are
 * the lesson's own objects shown with it; `where` is where its name hangs.
 */
const STEPS = [
  {
    act: 'hello', where: 'wall', word: 'SAFE AT HOME', hindi: 'घर में सुरक्षा', length: 7500, things: ['teddy'],
    say: { en: 'Hello kids! Let us learn how to stay safe at home.', hi: 'नमस्ते बच्चो! चलो सीखें कि घर में सुरक्षित कैसे रहें।' },
  },
  {
    act: 'iron', where: 'wall', word: 'HOT IRON', hindi: 'गरम इस्त्री', length: 9500, things: ['ironboard', 'teddy'],
    say: { en: 'Mummy is ironing. The iron is very hot! Never touch a hot iron.', hi: 'मम्मी कपड़े इस्त्री कर रही हैं। इस्त्री बहुत गरम है! गरम इस्त्री को कभी मत छुओ।' },
  },
  {
    act: 'socket', where: 'near', word: 'SOCKET', hindi: 'बिजली का सॉकेट', length: 9000, things: ['teddy'],
    say: { en: 'This is a plug socket. Never put your fingers in a plug socket!', hi: 'यह बिजली का सॉकेट है। सॉकेट में कभी उँगली मत डालो!' },
  },
  {
    act: 'knife', where: 'wall', word: 'KNIFE', hindi: 'चाकू', length: 9500, things: ['knife', 'teddy'],
    say: { en: 'A knife is very sharp. Knives are only for grown-ups.', hi: 'चाकू बहुत तेज़ होता है। चाकू सिर्फ़ बड़ों के लिए है।' },
  },
  {
    act: 'scissors', where: 'wall', word: 'SCISSORS', hindi: 'कैंची', length: 9500, things: ['scissors', 'teddy'],
    say: { en: 'Scissors are sharp too. Never play with scissors.', hi: 'कैंची भी तेज़ होती है। कैंची से कभी मत खेलो।' },
  },
  {
    act: 'medicine', where: 'wall', word: 'MEDICINE', hindi: 'दवाई', length: 10000, things: ['syrup', 'teddy'],
    say: { en: 'Medicine is not a sweet. Take medicine only from Mummy or Papa.', hi: 'दवाई टॉफ़ी नहीं है। दवाई सिर्फ़ मम्मी या पापा से ही लो।' },
  },
  {
    act: 'balcony', where: 'wall', word: 'BALCONY', hindi: 'बालकनी', length: 9500, things: ['chair', 'teddy'],
    say: { en: 'Never climb on the balcony wall. You can fall down!', hi: 'बालकनी की दीवार पर कभी मत चढ़ो। तुम गिर सकते हो!' },
  },
  {
    act: 'wet', where: 'wall', word: 'WET FLOOR', hindi: 'गीला फ़र्श', length: 10000, things: ['mop', 'bucket', 'teddy'],
    say: { en: 'The floor is wet. Walk slowly, do not run!', hi: 'फ़र्श गीला है। धीरे-धीरे चलो, दौड़ो मत!' },
  },
  {
    act: 'bye', where: 'wall', word: 'SAFE AT HOME', hindi: 'घर में सुरक्षा', length: 8000, things: ['teddy'],
    say: { en: 'Be careful, and stay safe at home!', hi: 'सावधान रहो, और घर में सुरक्षित रहो!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in safety-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

/** The page behind everything: seen only by a child in a headset who turns right round, the room being open behind them. */
const PAGE = '#fbe6c4';
/** The room's walls are this thick, and it is measured from its middle. */
const WALL = 0.15;

const props = [
  { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, radius: 45, floor: 18, shade: '#8a5a2a', strength: 0.36 } },
  {
    build: 'room', position: at(0, 0, room.back - WALL / 2 + room.depth / 2), contact: false, castShadow: false,
    params: { width: room.width, depth: room.depth, height: room.height, windows: 0, wall: room.wall, dado: room.dado, floor: room.floor, ceiling: room.ceiling },
    _comment: 'One warm corner of a home: three cream walls, a wooden floor, open towards the child.',
  },
  { build: 'safetylife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The room the home safety lesson is taught in: a cream wall three metres ahead of the child with one window in it, a wooden floor, a warm light. ' +
    'Nothing else stays: each step changes only the furniture (an ironing board, a low table, a balcony railing and a chair, a wet patch), and for the plug point, which is low on a wall, the child is near the wall. ' +
    'The people, everything hand-made and what happens on each step are `safetylife` (app/src/builders/safetylife.js); where everything stands is `safetyPlan` in app/src/builders/safety-plan.js. ' +
    'WRITTEN BY tools/build/homesafety.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.6, _comment: 'Kept only for its light: the room hides it.' },
  sun: {
    position: '-6.5 9 7.5', color: '#fff3e0', intensity: 1.35,
    _comment: 'To the left of the child and behind them: the front of each person and thing is in the light, and its shadow falls back and to the right.',
  },
  light: { sky: '#fff6e8', ground: '#ffe6c4', intensity: 0.85, _comment: 'Soft and warm: a wall in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: '0 0 -3', contact: 0.26, contactLift: 0.014, _comment: 'From the child to the back wall of the room.' },
  start: { position: at(0, plan.eye, 0), facing: 0, _comment: 'The eyes of whoever watches on a screen are a small child\'s own: the boy is met eye to eye.' },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** A real thing, grown `grow` times. */
const grown = (grow) => at(grow, grow, grow);
/** Laid on the board's leaning face: its long side across the view, its flat side to the child, its handle to mummy's side. */
const onBoard = { position: at(board.face.x, board.face.y + board.out.y * 0.03, board.face.z + board.out.z * 0.03), rotation: `0 -90 ${-board.tilt}` };

const THINGS = {
  // His teddy: safetylife.js stands it where each step wants it, and puts its helmet on.
  teddy: { id: 'teddy', model: need('realteddylight'), position: at(teddy.x, FLOOR, teddy.z), scale: grown(teddy.scale), contact: false },
  ironboard: { id: 'ironboard', model: need('realironboard'), position: at(ironing.x, FLOOR, ironing.z), rotation: `0 ${ironing.turn} 0`, contact: false, arrive: 'pop' },
  knife: { id: 'knife', model: need('realkitchenknife'), ...onBoard, scale: grown(blade.knife.scale), contact: false, castShadow: false, arrive: 'pop' },
  // The scissors' model has its handles the other way round from the knife's.
  scissors: { id: 'scissors', model: need('realscissorpair'), position: onBoard.position, rotation: `0 90 ${board.tilt}`, scale: grown(blade.scissors.scale), contact: false, castShadow: false, arrive: 'pop' },
  syrup: { id: 'syrup', model: need('realsyrup'), position: at(bottle.x, bottle.y, bottle.z), rotation: '0 -20 0', scale: grown(bottle.scale), contact: false, arrive: 'pop' },
  // The plastic chair by the balcony's railing (the railing and the town are drawn by safetylife.js).
  chair: { id: 'chair', model: need('realplasticchair'), position: at(balcony.chair.x, FLOOR, balcony.chair.z), rotation: `0 ${balcony.chair.turn} 0`, contact: false },
  mop: { id: 'mop', model: need('realmop'), position: at(wet.mop.x, FLOOR, wet.mop.z), contact: false },
  bucket: { id: 'bucket', model: need('realbucket'), position: at(wet.bucket.x, FLOOR, wet.bucket.z), scale: '1.3 1.3 1.3', contact: false },
};

const font = await loadFont();
const tables = await loadTables();
const sign = Object.fromEntries(Object.entries(plan.signs).map(([where, one]) => [where, signs(font, one)]));

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = Object.values(THINGS);
const titleKey = 'Title';
for (const each of STEPS) {
  const key = each.act === 'hello' || each.act === 'bye' ? titleKey : each.act[0].toUpperCase() + each.act.slice(1);
  const names = sign[each.where](key, each.word, each.hindi, SAFETY_COLOUR);
  for (const one of names) if (!objects.some((o) => o.id === one.id)) objects.push(one);
  step(each.say, each.length, { show: [...names.map((one) => one.id), ...each.things] });
}

/**
 * How wide a Hindi card is for each metre of its height: as wide as its words
 * and a margin. Left to itself a card allows a full letter's width for every
 * letter, and a short name sits lost in the middle of a long card. A letter
 * counts one, a space and a mark that stands beside its letter (ा ि ी ॉ ो ौ)
 * a little over half, a mark above or below nothing.
 */
const cardWide = (text) => {
  let n = 0;
  for (const c of text) n += /[\u093e\u093f\u0940\u0949\u094b\u094c]/.test(c) ? 0.55 : /[\u0900-\u0903\u093a-\u094f\u0951-\u0957\u0962\u0963]/.test(c) ? 0 : c === ' ' ? 0.6 : 1;
  return 0.33 * n + 0.6;
};

// The names are painted wood on the wall, all alike: thin, still (a name that bobs is hard to read), and each Hindi card as wide as its own words.
for (const o of objects) {
  if (o.build === 'glyph') o.params.width = Math.round(o.params.height * cardWide(o.params.char) * 100) / 100;
  if (o.build !== 'letter3d') continue;
  o.params.depth = Math.max(0.03, Math.round(o.params.height * 16) / 100);
  o.params.float = false;
  o.params.drop = 0;
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Safe and unsafe at home, in one warm corner of a home: a cream wall with a window, a wooden floor, a boy, his mummy and his teddy in a yellow helmet. "Hello kids!" first, under SAFE AT HOME. ' +
    'Then one danger a step, and no sign ever covers it: the thing is big and in front and warns in its own way (heat, one small flash, a glint, a warm light behind it); the boy comes in with his hands behind his back and they stay there (a small child copies what is seen), he stops well short, steps back and shakes his head; the grown-up does what a grown-up does; and when it is done they smile (a smile laid over faces that cannot move). ' +
    'HOT IRON (mummy ironing, waves of heat), SOCKET (near the wall: a plug point and one small flash; he goes back to his teddy), KNIFE (big on a blue cloth tipped up on the low table; mummy slices a tomato with it, her head down, and lays it down), SCISSORS (mummy puts them in the pot on the high shelf), MEDICINE (a bottle and a wrapped sweet; mummy pours one small spoonful and holds it to his lips), BALCONY (the teddy wobbles on a chair by the railing, the town far below; mummy pulls the chair away; he looks out with both feet down). ' +
    'WET FLOOR is the safe way itself: he comes running, stops, and goes round the shining floor in tiny slow steps, arms out, eyes on the floor. Last, the teddy in his arms and mummy\'s hand on his head: "Be careful, and stay safe at home!" ' +
    'Covers the sheet\'s Nursery EVS "Safe and unsafe things at home" and LKG EVS "Safety at home". ' +
    `What happens on each step is \`acts\` ("${ACTS.join(' ')}"). Words, layout and the place come from tools/build/homesafety.js: change them there.`,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
