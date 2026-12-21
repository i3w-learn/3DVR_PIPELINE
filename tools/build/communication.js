#!/usr/bin/env node
/**
 * Lay the means of communication lesson out in a lane of an old town.
 *
 *   node tools/build/communication.js   writes app/stages/mohallagali.json
 *                                       and app/lessons/gk-ukg-means-of-communication.json
 *
 * Each way of sending news, one at a time, each one somebody USING it, in a
 * paved lane of old houses (मोहल्ले की गली): a girl posts a letter in the red
 * post box; a woman at the yellow phone booth picks up the telephone and
 * talks; a boy strolls down the lane talking on a mobile; grandmother on her
 * charpai turns on the radio and the notes float out; two children on a mat
 * watch a cartoon on the television; grandmother reads the newspaper; a girl
 * types an email on a computer, clicks send and the letter flies off the
 * screen; two friends talk face to face; and all of them wave goodbye.
 *
 * The people, what they do and the things they use are
 * app/src/builders/commlife.js. Where everything stands is `commPlan` in
 * app/src/builders/comm-plan.js. The name of each hangs in the air over its
 * corner of the lane, in solid letters with its Hindi on a card under it.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (gk-ukg-means-of-communication-s04.mp3): adding or moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, COMM_COLOURS, commPlan } from '../../app/src/builders/comm-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-ukg-means-of-communication';
const STAGE = 'mohallagali';
const plan = commPlan();
const { postbox, charpai, radio, tv } = plan;
// The names hang higher than comm-plan.js has them, against the sky over the roofs and not against the
// houses at the lane's end, where dark letters could not be read; and the long title may run wider.
for (const one of Object.values(plan.signs)) {
  const far = one.word.z < -5;
  const up = far ? 0.95 : 0.6;
  one.word = { ...one.word, y: one.word.y + up, ...(far ? { most: 0.5, widest: 3.0 } : {}) };
  one.hindi = { ...one.hindi, y: one.hindi.y + up };
}
plan.signs.tv = { ...plan.signs.tv, stand: { x: 1.2 } }; // clear of the phone booth's roof
plan.signs.title = { ...plan.signs.middle, word: { ...plan.signs.middle.word, widest: 3.0 } };
const deg = (r) => Math.round((r * 180) / Math.PI * 10) / 10;

/**
 * The steps, in order, one for each act in comm-plan.js. `where` is which
 * corner of the lane the name hangs over; `word` and `hindi` are the name.
 */
const STEPS = [
  {
    act: 'hello', where: 'title', word: 'COMMUNICATION', hindi: 'संचार के साधन', colour: COMM_COLOURS.title, length: 8000,
    say: { en: 'Hello kids! Today we will learn how we send news and talk to each other. These are the means of communication.', hi: 'नमस्ते बच्चो! आज हम सीखेंगे कि हम एक-दूसरे तक बात और खबर कैसे पहुँचाते हैं। इन्हें संचार के साधन कहते हैं।' },
  },
  {
    act: 'letter', where: 'post', word: 'LETTER', hindi: 'पत्र', colour: COMM_COLOURS.letter, length: 9000,
    say: { en: 'We write a letter and drop it in the post box. The postman takes it far away.', hi: 'हम पत्र लिखते हैं और उसे लेटरबॉक्स में डालते हैं। डाकिया उसे दूर तक पहुँचाता है।' },
  },
  {
    act: 'telephone', where: 'booth', word: 'TELEPHONE', hindi: 'टेलीफ़ोन', colour: COMM_COLOURS.telephone, length: 9000,
    say: { en: 'On the telephone we can talk to someone far away. Hello, Nani!', hi: 'टेलीफ़ोन पर हम दूर बैठे किसी से बात कर सकते हैं। हैलो नानी!' },
  },
  {
    act: 'mobile', where: 'middle', word: 'MOBILE', hindi: 'मोबाइल फ़ोन', colour: COMM_COLOURS.mobile, length: 9000,
    say: { en: 'A mobile phone goes everywhere with us. We can talk while we walk.', hi: 'मोबाइल फ़ोन हमारे साथ हर जगह जाता है। हम चलते-चलते भी बात कर सकते हैं।' },
  },
  {
    act: 'radio', where: 'charpai', word: 'RADIO', hindi: 'रेडियो', colour: COMM_COLOURS.radio, length: 9000,
    say: { en: 'Grandma turns on the radio. We listen to songs and news on the radio.', hi: 'दादी रेडियो चलाती हैं। रेडियो पर हम गाने और समाचार सुनते हैं।' },
  },
  {
    act: 'television', where: 'tv', word: 'TELEVISION', hindi: 'टेलीविज़न', colour: COMM_COLOURS.television, length: 9500,
    say: { en: 'On the television we can see and hear news, stories and cartoons.', hi: 'टेलीविज़न पर हम समाचार, कहानियाँ और कार्टून देख और सुन सकते हैं।' },
  },
  {
    act: 'newspaper', where: 'charpai', word: 'NEWSPAPER', hindi: 'अख़बार', colour: COMM_COLOURS.newspaper, length: 9000,
    say: { en: 'Every morning, Grandma reads the news in the newspaper.', hi: 'दादी हर सुबह अख़बार में खबरें पढ़ती हैं।' },
  },
  {
    act: 'computer', where: 'desk', word: 'COMPUTER', hindi: 'कंप्यूटर', colour: COMM_COLOURS.computer, length: 9500,
    say: { en: 'On a computer we can write an email and send it. It reaches in a second!', hi: 'कंप्यूटर पर हम ईमेल लिखकर भेज सकते हैं। वह पल भर में पहुँच जाता है!' },
  },
  {
    act: 'talk', where: 'middle', word: 'TALKING', hindi: 'बातचीत', colour: COMM_COLOURS.talk, length: 9000,
    say: { en: 'And the easiest way of all: we talk to each other, face to face!', hi: 'और सबसे आसान तरीका: हम आमने-सामने एक-दूसरे से बात करते हैं!' },
  },
  {
    act: 'bye', where: 'title', word: 'COMMUNICATION', hindi: 'संचार के साधन', colour: COMM_COLOURS.title, length: 11000,
    say: { en: 'Letter, telephone, mobile, radio, television, newspaper and computer. These are the means of communication!', hi: 'पत्र, टेलीफ़ोन, मोबाइल, रेडियो, टेलीविज़न, अख़बार और कंप्यूटर। ये हैं संचार के साधन!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in comm-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const house = (model, x, z, turn, scale = 1) => ({
  model, position: at(x, 0, z), rotation: `0 ${turn} 0`, contact: false,
  ...(scale !== 1 ? { scale: at(scale, scale, scale) } : {}),
});

const props = [
  // The lane: paved from house to house. A plain pale floor is what shows a shadow best.
  {
    build: 'path', position: '0 0 -6', contact: false, castShadow: false,
    params: { length: 40, width: 9, kerb: 0.12, surface: 'plaster', tint: '#d8ccb6', repeat: 30 },
  },
  { build: 'commlife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },

  // The things the people use that are models: the post box, the charpai, the radio on its stool, the television on its cabinet.
  { model: 'realpostbox', position: at(postbox.x, 0, postbox.z), rotation: `0 ${deg(postbox.facing)} 0`, contact: false },
  { model: 'realcharpai', position: at(charpai.x, 0, charpai.z), rotation: `0 ${deg(charpai.turn)} 0`, contact: false },
  { model: 'realradio', position: at(radio.x, radio.y, radio.z), rotation: `0 ${deg(radio.turn)} 0`, contact: false },
  { model: 'realoldtv', position: at(tv.x, tv.cabinet, tv.z), rotation: `0 ${deg(tv.turn)} 0`, contact: false },

  // The houses down both sides of the lane, their fronts to it.
  // The two nearest are the bright ones (red brick on the shaded side, blue plaster in the sun): the grey stone
  // house and the dark verandah house stood here first, and their walls were two dark slabs down the sides of every picture.
  house('realbrickshop', -8.6, -3.4, 90),
  house('realverandahouse', -8.6, -14.4, 90),
  house('realshophouse', 8.3, -3.0, -90),
  house('realoldhouse', 9.0, -12.6, -90),
  // The far end, where the lane turns: a shop across it.
  house('realbrickshop', -1.2, -23.5, 0),
  house('realoldhouse', 9.0, -22.5, 0),
  house('realoldhouse', -11.5, -23.0, 0),
  // Behind the child: the wall of a yard across the lane, and a house each side of it.
  { model: 'realyardwall', position: '-3.13 0 5.2', rotation: '0 180 0', contact: false },
  { model: 'realyardwall', position: '3.13 0 5.2', rotation: '0 180 0', contact: false },
  house('realverandahouse', -8.6, 7.6, 90),
  house('realshophouse', 8.3, 7.4, -90),
  // What a lane has in it: a street light, a neem tree, a bicycle against a wall, pots and a sleepy dog.
  house('realroadlight', -4.2, -9.5, 90),
  house('realneem', 3.6, -15.5, 30, 0.8),
  house('realbicyclelight', 3.9, -8.2, 15),
  house('realmatka', -3.85, -6.6, 0),
  house('realpottedplant', -3.9, -1.4, 0),
  house('realpottedplant', 3.9, -0.9, 0),
];

const stage = {
  id: STAGE,
  _comment:
    'A lane of an old town (मोहल्ले की गली): the place the means of communication lesson is taught in. ' +
    'Paved from house to house, old houses down both sides with their fronts to it, a shop across its far end and a yard wall behind the child. ' +
    'In front on the left, the red post box; on the right, a yellow phone booth with a red telephone on its table; further back on the left a charpai with a stool and a radio on it, on the right a television on a cabinet with a striped mat before it, and in the middle a table with a computer. ' +
    'The people and what they do on each step, and the things they use, are `commlife` (app/src/builders/commlife.js); `acts` is what they do, in step order. Where everything stands is `commPlan` in app/src/builders/comm-plan.js. ' +
    'WRITTEN BY tools/build/communication.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '-4.5 10.5 11', color: '#fff3e0', intensity: 2.25,
    _comment: 'Behind the child and a little to the left, down the lane: the lane is in sun from side to side, and every person and thing in it throws a clear dark shadow forward and a little right, across the pale paving.',
  },
  light: { sky: '#e2e9ee', ground: '#a69c8c', intensity: 0.22 },
  fog: { color: '#d6dfe4', near: 34, far: 115 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0 0 -4', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const BUDGET = {
  distinctProps: 16,
  why:
    'Fifteen different models stand in the lane (the post box, the charpai, the radio, the television, four kinds of house, a yard wall, a street light, a neem, a bicycle, a pot and two plants) where a place is allowed four: ' +
    'the lesson is the things themselves, and a lane is known by its houses. The heaviest is the neem tree; the houses are one to two thousand triangles each. ' +
    'Not in the checker\'s sum, because they are built and not placed: the five people (about 6,000 triangles each; a page shows one to five of them), the phone booth, stool, cabinet, mat, table and computer (one mesh), the telephone, and what is held.',
};

const font = await loadFont();
const tables = await loadTables();
const sign = Object.fromEntries(Object.entries(plan.signs).map(([where, one]) => [where, signs(font, one)]));

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
/**
 * The radio, the newspaper, the television and the computer are at the back of the lane, five to six steps
 * from where the lesson starts: from there each was a small thing far off, though it is what the voice is
 * naming. For those four steps the child is walked two steps up the lane, to stand in front of the thing.
 * Every other step is taught from the start.
 */
const WALK = {
  radio: '-1.5 0 -2', newspaper: '-1.5 0 -2',
  television: '1.3 0 -1.9',
  computer: '0.2 0 -1.8',
};
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = sign[each.where](key, each.word, each.hindi, each.colour);
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id), ...(WALK[each.act] ? { stand: WALK[each.act] } : {}) });
}
// The voice waits for the walk (about two seconds), so a walked-to step must last its clip AND its walk.
// These two were fitted to the clip alone and would have cut the Odia line short; the others have room.
const AT_LEAST = { television: 11000, computer: 10500 };
STEPS.forEach((each, i) => { if (AT_LEAST[each.act]) steps[i].duration = Math.max(steps[i].duration, AT_LEAST[each.act]); });

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The means of communication, in a lane of an old town (app/stages/mohallagali.json), each one somebody USING it. ' +
    '"Hello kids!": a girl and a boy wave. Then: the girl walks to the red post box with a letter and drops it in; a woman at the phone booth lifts the handset to her ear and talks; ' +
    'a boy strolls across the lane with a mobile at his ear, talking; grandmother on the charpai turns the radio\'s knob and notes of music float up out of it while she sways; ' +
    'two children on a mat watch a cartoon on the television, and point and laugh; grandmother reads the newspaper, held open in both hands; ' +
    'a girl types an email on the computer and clicks send, and the letter flies off the screen and a tick comes up; two friends talk face to face, one talking while the other nods, by turns; and all five wave goodbye. ' +
    'The name of each hangs over its corner of the lane in solid letters, with its Hindi on a card under it. ' +
    `What the people do on each step is \`acts\` in app/stages/${STAGE}.json ("${ACTS.join(' ')}"); they are app/src/builders/commlife.js. ` +
    'Words, layout and the place all come from tools/build/communication.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
