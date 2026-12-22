#!/usr/bin/env node
/**
 * Lay the "safe and unsafe at home" lesson out in the living room of a town flat.
 *
 *   node tools/build/homesafety.js     rewrites app/stages/safehome.json
 *                                      and app/lessons/evs-lkg-home-safety.json
 *
 * The child sits in the living room of a flat a few floors up: the wall with
 * the television ahead, the kitchen behind a glass-block wall on the left, and
 * on the right the balcony, with the town's other buildings beyond its wall.
 * A boy their own size and his mummy live here. "Hello kids!", then one
 * danger a step, each shown the same calm way: the boy goes up to it, his
 * hand goes out, a big red "no" sign springs up over it, and he steps back
 * and shakes his head at the child. Where a grown-up should do it, mummy
 * does: she irons, and she takes the knife, the scissors and the medicine.
 *
 *   HOT IRON   on the ironing board, steaming, mummy ironing
 *   SOCKET     the switchboard low on the wall; he bends to it, finger out
 *   KNIFE      on a chopping board on the low table
 *   SCISSORS   on the low table
 *   MEDICINE   a bottle of syrup on the low table
 *   BALCONY    he puts a knee up to climb the balcony wall
 *   WET FLOOR  the safe way itself: he walks slowly round it, a green tick
 *
 * The sheet asked for these two topics: Nursery EVS "Safe and unsafe things at
 * home" and LKG EVS "Safety at home". The kitchen's own dangers (the stove)
 * are left to the kitchen lesson; this is the rest of the home.
 *
 * The people, the red sign, the tick, the steam and the wet shine are
 * app/src/builders/safetylife.js; where everything stands is safetyPlan in
 * app/src/builders/safety-plan.js, which this reads too. The lesson's words
 * are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, SAFETY_COLOURS, safetyPlan } from '../../app/src/builders/safety-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-lkg-home-safety';
const STAGE = 'safehome';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };

const plan = safetyPlan();
const { room, board, pier, socket, table, stool, wet } = plan;
/** The room's floor is a little above the ground: everything stands on it. */
const FLOOR = 0.08;

/**
 * The steps. `act` is what happens (a method of safetylife.js); `things` are
 * the lesson's own objects shown with it; `where` is where its name hangs.
 */
// The names hang in front of the dark wood of the television wall, where the plan's deep colours
// (chosen for a pale wall) could not be read: here each is the same hue, made bright.
const C = { ...SAFETY_COLOURS, title: '#ff5647', iron: '#ff8a1c', socket: '#c98bff', knife: '#57a8ff', scissors: '#2fd6c3', medicine: '#ff66a8', balcony: '#ffb040', wet: '#3fc2ff' };
const STEPS = [
  {
    act: 'hello', where: 'middle', word: 'SAFE AT HOME', hindi: 'घर में सुरक्षा', colour: C.title, length: 7500, things: [],
    say: { en: 'Hello kids! Let us learn how to stay safe at home.', hi: 'नमस्ते बच्चो! चलो सीखें कि घर में सुरक्षित कैसे रहें।' },
  },
  {
    act: 'iron', where: 'middle', word: 'HOT IRON', hindi: 'गरम इस्त्री', colour: C.iron, length: 9500, things: ['ironboard'],
    say: { en: 'Mummy is ironing. The iron is very hot! Never touch a hot iron.', hi: 'मम्मी कपड़े इस्त्री कर रही हैं। इस्त्री बहुत गरम है! गरम इस्त्री को कभी मत छुओ।' },
  },
  {
    act: 'socket', where: 'left', word: 'SOCKET', hindi: 'बिजली का सॉकेट', colour: C.socket, length: 9000, things: [],
    say: { en: 'This is a plug socket. Never put your fingers in a plug socket!', hi: 'यह बिजली का सॉकेट है। सॉकेट में कभी उँगली मत डालो!' },
  },
  {
    act: 'knife', where: 'middle', word: 'KNIFE', hindi: 'चाकू', colour: C.knife, length: 9500, things: ['table', 'knife'],
    say: { en: 'A knife is very sharp. Knives are only for grown-ups.', hi: 'चाकू बहुत तेज़ होता है। चाकू सिर्फ़ बड़ों के लिए है।' },
  },
  {
    act: 'scissors', where: 'middle', word: 'SCISSORS', hindi: 'कैंची', colour: C.scissors, length: 9500, things: ['table', 'scissors'],
    say: { en: 'Scissors are sharp too. Never play with scissors.', hi: 'कैंची भी तेज़ होती है। कैंची से कभी मत खेलो।' },
  },
  {
    act: 'medicine', where: 'middle', word: 'MEDICINE', hindi: 'दवाई', colour: C.medicine, length: 10000, things: ['table', 'syrup'],
    say: { en: 'Medicine is not a sweet. Take medicine only from Mummy or Papa.', hi: 'दवाई टॉफ़ी नहीं है। दवाई सिर्फ़ मम्मी या पापा से ही लो।' },
  },
  {
    act: 'balcony', where: 'right', word: 'BALCONY', hindi: 'बालकनी', colour: C.balcony, length: 9500, things: [],
    say: { en: 'Never climb on the balcony wall. You can fall down!', hi: 'बालकनी की दीवार पर कभी मत चढ़ो। तुम गिर सकते हो!' },
  },
  {
    act: 'wet', where: 'middle', word: 'WET FLOOR', hindi: 'गीला फ़र्श', colour: C.wet, length: 10000, things: ['wetsign', 'mop', 'bucket'],
    say: { en: 'The floor is wet. Walk slowly, do not run!', hi: 'फ़र्श गीला है। धीरे-धीरे चलो, दौड़ो मत!' },
  },
  {
    act: 'bye', where: 'middle', word: 'SAFE AT HOME', hindi: 'घर में सुरक्षा', colour: C.title, length: 8000, things: [],
    say: { en: 'Be careful, and stay safe at home!', hi: 'सावधान रहो, और घर में सुरक्षित रहो!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in safety-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const wall = (x, z, turn, long, high, colour = '#ebe3d4', trim = colour, thick = 0.15) => ({
  build: 'wall', position: at(x, 0, z), rotation: `0 ${turn} 0`, contact: false, castShadow: false,
  params: { length: long, height: high, thickness: thick, pillarEvery: 99, gate: 0, wall: colour, trim },
});
const balconyLong = room.front - room.back;
const balconyMid = (room.front + room.back) / 2;
const balconyX = (room.balcony.from + room.balcony.to) / 2;

const props = [
  // The flat's living room and kitchen ("interior (4) Living room + kitchen"),
  // its sofa and coffee table taken out at intake to leave the floor clear.
  // Set so the child sits in the living room, facing the television wall.
  { model: need('realflatroom'), position: '-2.6 0 -1.6', contact: false, castShadow: false },
  // The wall behind the child, across the whole room and the balcony's end, with the front door in it.
  wall(0.85, room.front + 0.08, 0, 6.2, room.ceiling + 0.05),
  { model: need('realdoor'), position: at(-1.05, FLOOR, room.front - 0.02), rotation: '0 180 0', contact: false, castShadow: false },
  { model: need('realclock'), position: at(0.55, 2.0, room.front - 0.02), rotation: '0 180 0', scale: '1.3 1.3 1.3', contact: false, castShadow: false },
  // The short plastered wall in front of the glass blocks, with the switchboard low on it.
  wall(pier.x, pier.z, 90, pier.long, pier.high, '#efe7d8', '#efe7d8', pier.thick),
  { model: need('realswitchboard'), position: at(socket.x, socket.y - 0.05, socket.z), rotation: '0 90 0', scale: `${n3(socket.scale)} ${n3(socket.scale)} ${n3(socket.scale)}`, contact: false, castShadow: false },
  // The balcony: its floor, its low wall, and the end walls that close it on either side.
  {
    build: 'path', position: at(balconyX, FLOOR - 0.005, balconyMid), contact: false, castShadow: false,
    params: { length: balconyLong, width: room.balcony.to - room.balcony.from + 0.1, kerb: 0, surface: 'plaster', tint: '#cfc6b6', repeat: 6 },
  },
  wall(stool.wall, balconyMid, 90, balconyLong, stool.wallHigh, '#efe6d6', '#8a5a36', 0.16),
  wall(balconyX, room.back - 0.05, 0, room.balcony.to - room.balcony.from + 0.2, room.ceiling + 0.05),
  // What is out on the balcony: the plastic chair a child might climb, and plants in pots.
  { model: need('realplasticchair'), position: at(stool.x, FLOOR, stool.z), rotation: '0 -70 0', contact: false },
  { model: need('realpottedplant'), position: at(3.35, FLOOR, -4.25), scale: '0.75 0.75 0.75', contact: false },
  { model: need('realpottedplant'), position: at(3.35, FLOOR, 0.9), rotation: '0 90 0', scale: '0.7 0.7 0.7', contact: false },
  // The town beyond the balcony, stood below the floor so only the upper floors show: the flat is high up.
  { model: need('realflatsfour'), position: '18 -8 -8', rotation: '0 -80 0', contact: false, castShadow: false },
  { model: need('realflatsfive'), position: '22 -9 10', rotation: '0 -100 0', contact: false, castShadow: false },
  { model: need('realofficeblock'), position: '50 -10 -14', rotation: '0 -90 0', contact: false, castShadow: false },
  { model: need('realflatsnine'), position: '30 -8 -30', rotation: '0 -60 0', contact: false, castShadow: false },
  { model: need('realhighrise'), position: '60 -10 22', scale: '0.48 0.48 0.48', contact: false, castShadow: false },
  // A white plastered ceiling just under the room model's own, which is a dark rough slab that hung over every picture like a lid.
  { build: 'solidshape', position: at(-1.05, room.ceiling - 0.1, (room.front + room.back) / 2), scale: `${n3(room.right + 4.2)} 0.04 ${n3(room.front - room.back + 0.1)}`, contact: false, castShadow: false, params: { kind: 'cube', size: 1, color: '#f4efe6' } },
  { build: 'safetylife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The living room of a town flat a few floors up, for the home safety lesson. Grey-wood floor, the wall with the television and its cabinet ahead, the kitchen behind a glass-block wall on the left with a short plastered wall in front of it (a switchboard low down), the front door behind the child, and on the right the balcony with a low wall, a plastic chair and pots, and the town\'s other buildings beyond, stood below the floor so only their upper floors show. ' +
    'No grass and no hills (Manas, 16 December 2026). The room throws no shadow of its own, so the sun comes in low from the balcony side and every person has a clear shadow across the floor. ' +
    'The people and what they do on each step are `safetylife` (app/src/builders/safetylife.js); where everything stands is `safetyPlan` in app/src/builders/safety-plan.js. ' +
    'WRITTEN BY tools/build/homesafety.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, turn: 5, _comment: 'Dimmed so the sun, not the sky, lights the room: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '10 8 2', color: '#fff3e0', intensity: 2.3,
    _comment: 'Low, from the balcony on the child\'s right and a little behind: the people\'s fronts are lit and their shadows fall left across the floor.',
  },
  light: { sky: '#f4ede4', ground: '#c9a27f', intensity: 0.42, _comment: 'More soft light than outdoors: a room throws light back off its walls.' },
  fog: { color: '#e4e2dc', near: 45, far: 160 },
  shadows: true,
  shadow: { extent: 6, mapSize: 3072, centre: '0.4 0 -2.4', contactLift: 0.02, _comment: 'The box is the room and no more, so a shadow is drawn sharp.' },
  start: { position: `0 ${n3(1.15 + FLOOR)} 0`, facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const top = table.top + FLOOR;
const onTable = (dx, dz) => at(table.x + dx, top, table.z + dz);
const THINGS = {
  ironboard: { id: 'ironboard', model: need('realironboard'), position: at(board.x, FLOOR, board.z), rotation: `0 ${board.turn} 0`, contact: false, arrive: 'pop' },
  table: { id: 'table', model: need('realwoodtable'), position: at(table.x, FLOOR, table.z), scale: table.scale.map(n3).join(' '), contact: false },
  knife: { id: 'knife', model: need('realkitchenknife'), position: onTable(0, 0.02), rotation: '0 65 0', scale: '1.6 1.6 1.6', contact: false, arrive: 'pop' },
  scissors: { id: 'scissors', model: need('realscissorpair'), position: onTable(0, 0.02), rotation: '0 60 0', scale: '2.2 2.2 2.2', contact: false, arrive: 'pop' },
  syrup: { id: 'syrup', model: need('realsyrup'), position: onTable(0, 0.02), rotation: '0 -20 0', scale: '1.9 1.9 1.9', contact: false, arrive: 'pop' },
  wetsign: { id: 'wetsign', model: need('realwetsign'), position: at(wet.x - 0.95, FLOOR, wet.z - 0.35), rotation: '0 25 0', scale: '1.15 1.15 1.15', contact: false, arrive: 'pop' },
  mop: { id: 'mop', model: need('realmop'), position: at(2.05, FLOOR, -3.35), rotation: '0 -60 -10', contact: false },
  bucket: { id: 'bucket', model: need('realbucket'), position: at(1.35, FLOOR, -4.15), scale: '1.4 1.4 1.4', contact: false },
};

const font = await loadFont();
const tables = await loadTables();
const sign = Object.fromEntries(Object.entries(plan.signs).map(([where, one]) => [where, signs(font, { ...one, word: { ...one.word, y: one.word.y + FLOOR }, hindi: { ...one.hindi, y: one.hindi.y + FLOOR } })]));

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = Object.values(THINGS);
const titleKey = 'Title';
for (const each of STEPS) {
  const key = each.act === 'hello' || each.act === 'bye' ? titleKey : each.act[0].toUpperCase() + each.act.slice(1);
  const names = sign[each.where](key, each.word, each.hindi, each.colour);
  for (const one of names) if (!objects.some((o) => o.id === one.id)) objects.push(one);
  step(each.say, each.length, { show: [...names.map((one) => one.id), ...each.things] });
}

const BUDGET = {
  triangles: 150000,
  distinctProps: 16,
  why:
    'A home is known by its things: the room itself (one model, about 29,000 triangles, with its kitchen, television wall and lamps), the door, a clock, the switchboard, the balcony\'s chair and pots, and the town\'s buildings beyond the balcony (five kinds, a few thousand each, throwing no shadow). ' +
    'Each step adds one or two things: the ironing board, the low table and a knife, scissors or a bottle, or the wet-floor sign, mop and bucket. ' +
    'Not in the checker\'s sum, because they are built and not placed: the boy and his mummy (about 6,000 triangles each), the red sign, the tick, the steam and the wet shine.',
};

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Safe and unsafe at home, in the living room of a town flat with a balcony. "Hello kids!" first, under SAFE AT HOME, the boy and his mummy waving. ' +
    'Then one danger a step, each the same way: the boy goes up to it, his hand goes out, a red "no" sign springs up over it, he steps back and shakes his head. ' +
    'HOT IRON (mummy ironing, steam rising), SOCKET (the switchboard low on the wall), KNIFE, SCISSORS and MEDICINE (each on the low table; mummy comes and takes it), BALCONY (he puts a knee up to climb its wall). ' +
    'WET FLOOR is the safe way itself: he walks slowly round the shining wet patch, under a green tick. Last, both wave under the tick: "Be careful, and stay safe at home!" ' +
    'Covers the sheet\'s Nursery EVS "Safe and unsafe things at home" and LKG EVS "Safety at home". ' +
    `What happens on each step is \`acts\` ("${ACTS.join(' ')}"). Words, layout and the place come from tools/build/homesafety.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
