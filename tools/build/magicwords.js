#!/usr/bin/env node
/**
 * Lay the magic words lesson out at a town bus stand.
 *
 *   node tools/build/magicwords.js     writes app/stages/busadda.json
 *                                      and app/lessons/eng-nur-magic-words.json
 *
 * Good manners, one at a time, each one somebody DOING it, at the bus stand
 * of a small town, by a sweet stall: two children wave hello; a girl
 * joins her hands and says namaste to the shopkeeper; at the counter she
 * asks for a sweet, please, and takes the lollipop with a thank you and a
 * bow; a running boy bumps into her, stops, and says sorry with his hands
 * joined; he comes from the bus shelter, asks two children chatting in his way
 * to excuse him, and they step aside; four children stand in a line at the
 * door of the bus and wait their turn to climb in; and all of them wave goodbye.
 *
 * The people and what they do are app/src/builders/mannerslife.js. Where
 * everything stands is `mannersPlan` in app/src/builders/manners-plan.js.
 * The name of each manner hangs in the air over its scene, in solid letters
 * with its Hindi on a card under it.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (eng-nur-magic-words-s04.mp3): adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, MANNERS_COLOURS, mannersPlan } from '../../app/src/builders/manners-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-magic-words';
const STAGE = 'busadda';
const plan = mannersPlan();
const { counter, bus } = plan;

/**
 * The steps, in order, one for each act in manners-plan.js. `where` is which
 * scene the name hangs over; `word` and `hindi` are the name.
 */
const STEPS = [
  {
    act: 'hello', where: 'middle', word: 'MAGIC WORDS', hindi: 'जादुई शब्द', colour: MANNERS_COLOURS.title, length: 7000,
    say: { en: 'Hello kids! Today we will learn the magic words.', hi: 'नमस्ते बच्चो! आज हम जादुई शब्द सीखेंगे।' },
  },
  {
    act: 'hi', where: 'middle', word: 'HELLO', hindi: 'हैलो', colour: MANNERS_COLOURS.hello, length: 8500,
    say: { en: 'When we meet a friend, we wave and say hello!', hi: 'जब हम किसी दोस्त से मिलते हैं, तो हाथ हिलाकर हैलो कहते हैं!' },
  },
  {
    act: 'namaste', where: 'middle', word: 'NAMASTE', hindi: 'नमस्ते', colour: MANNERS_COLOURS.namaste, length: 8000,
    say: { en: 'When we meet an elder, we join our hands and say namaste.', hi: 'जब हम किसी बड़े से मिलते हैं, तो हाथ जोड़कर नमस्ते कहते हैं।' },
  },
  {
    act: 'please', where: 'shop', word: 'PLEASE', hindi: 'कृपया', colour: MANNERS_COLOURS.please, length: 8000,
    say: { en: 'When we ask for something, we say please. One sweet, please!', hi: 'जब हमें कुछ चाहिए, तो हम कृपया कहते हैं। कृपया एक टॉफ़ी दीजिए!' },
  },
  {
    act: 'thanks', where: 'shop', word: 'THANK YOU', hindi: 'धन्यवाद', colour: MANNERS_COLOURS.thanks, length: 8000,
    say: { en: 'When someone gives us something, we say thank you.', hi: 'जब कोई हमें कुछ देता है, तो हम धन्यवाद कहते हैं।' },
  },
  {
    act: 'sorry', where: 'middle', word: 'SORRY', hindi: 'माफ़ कीजिए', colour: MANNERS_COLOURS.sorry, length: 8500,
    say: { en: 'Oops! When we bump into someone by mistake, we say sorry.', hi: 'अरे! जब गलती से किसी को धक्का लग जाए, तो हम कहते हैं — माफ़ कीजिए।' },
  },
  {
    act: 'excuse', where: 'middle', word: 'EXCUSE ME', hindi: 'ज़रा रास्ता दीजिए', colour: MANNERS_COLOURS.excuse, length: 9000,
    say: { en: 'When we want to pass, we say excuse me.', hi: 'जब हमें आगे जाना हो, तो हम कहते हैं — ज़रा रास्ता दीजिए।' },
  },
  {
    act: 'turn', where: 'bus', word: 'WAIT', hindi: 'अपनी बारी', colour: MANNERS_COLOURS.turn, length: 11000,
    say: { en: 'We stand in a line and wait for our turn.', hi: 'हम लाइन में खड़े होकर अपनी बारी का इंतज़ार करते हैं।' },
  },
  {
    act: 'bye', where: 'middle', word: 'MAGIC WORDS', hindi: 'जादुई शब्द', colour: MANNERS_COLOURS.title, length: 9000,
    say: { en: 'Hello, namaste, please, thank you, sorry. Magic words make everyone happy!', hi: 'हैलो, नमस्ते, कृपया, धन्यवाद, माफ़ कीजिए। जादुई शब्द सबको खुश कर देते हैं!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in manners-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const props = [
  // The stand: paved from wall to wall. A plain pale floor is what shows a shadow best.
  {
    build: 'path', position: '0 0 -3', contact: false, castShadow: false,
    params: { length: 34, width: 30, kerb: 0, surface: 'plaster', tint: '#d6cdbd', repeat: 28 },
  },
  { build: 'mannerslife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },

  // The sweet stall: a wooden counter end-on to the child, a big umbrella over the shopkeeper's side, sweets on it.
  { model: 'realwoodtable', position: at(counter.x, 0, counter.z), rotation: '0 90 0', contact: false },
  { model: 'realumbrella', position: at(counter.x + 1.5, 0, counter.z - 1.1), rotation: '0 30 0', scale: '1.3 1.3 1.3', contact: false },
  { model: 'realclaypot', position: at(counter.x + 0.02, counter.top, counter.z - 0.3), scale: '0.9 0.9 0.9', contact: false },
  { model: 'reallollipop', position: at(counter.x + 0.0, counter.top + 0.12, counter.z - 0.3), rotation: '0 0 8', scale: '1.7 1.7 1.7', contact: false },
  { model: 'reallollipop', position: at(counter.x + 0.06, counter.top + 0.12, counter.z - 0.26), rotation: '6 70 -10', scale: '1.7 1.7 1.7', contact: false },
  { model: 'reallollipop', position: at(counter.x - 0.12, counter.top + 0.01, counter.z + 0.35), rotation: '90 0 30', scale: '1.6 1.6 1.6', contact: false },
  { model: 'realheartcandy', position: at(counter.x - 0.1, counter.top, counter.z + 0.05), rotation: '0 70 0', scale: '1.2 1.2 1.2', contact: false },

  // The town bus on the left, nose away from the child, its door open on the side facing the stand.
  { model: 'realbus', position: at(bus.x, 0, bus.z), rotation: `0 ${bus.facing} 0`, contact: false },
  // The shelter of the bus stop behind, and the road the buses come in by.
  { model: 'realbusshelter', position: '0.4 0 -7.6', rotation: '0 0 0', scale: '1.1 1.1 1.1', contact: false },
  {
    build: 'path', position: '0 0.012 -10.4', rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: 30, width: 4.4, kerb: 0.1, surface: 'asphalt', repeat: 10, lane: true },
  },
  // Houses and shops across the road and down both sides.
  { model: 'realverandahouse', position: '-2.6 0 -17', rotation: '0 0 0', contact: false },
  { model: 'realoldhouse', position: '7.5 0 -17.2', rotation: '0 0 0', contact: false },
  { model: 'realverandahouse', position: '9 0 -4.2', rotation: '0 -90 0', scale: '1.1 1.1 1.1', contact: false },
  { model: 'realoldhouse', position: '-10.2 0 3.4', rotation: '0 90 0', contact: false },
  // Flats beyond the roofs, so the stand is closed all round by the town and not by green hills.
  // (None straight ahead: the names hang there, and a wall of windows behind them made them hard to read. This block stands off to the left, behind the bus.)
  { model: 'realflatsfive', position: '-30 0 -24', rotation: '0 50 0', castShadow: false, contact: false },
  { model: 'realflatsfive', position: '22 0 -18', rotation: '0 -60 0', castShadow: false, contact: false },
  { model: 'realflatsfive', position: '-22 0 -8', rotation: '0 70 0', castShadow: false, contact: false },
  { model: 'realflatsfive', position: '2 0 20', rotation: '0 180 0', castShadow: false, contact: false },
  // Behind the child: the wall of a yard across the stand.
  { model: 'realyardwall', position: '-6.26 0 8.5', rotation: '0 180 0', contact: false },
  { model: 'realyardwall', position: '0 0 8.5', rotation: '0 180 0', contact: false },
  { model: 'realyardwall', position: '6.26 0 8.5', rotation: '0 180 0', contact: false },
  // What a bus stand has in it.
  { model: 'realroadlight', position: '4.6 0 -8', rotation: '0 -90 0', contact: false },
  { model: 'realauto', position: '5.6 0 -5.8', rotation: '0 -35 0', contact: false },
  { model: 'realbicycle', position: '6.2 0 -1.8', rotation: '0 15 0', contact: false },
  { model: 'realpostbox', position: '-6.3 0 -1.2', rotation: '0 70 0', contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The bus stand of a small town (बस अड्डा): the place the magic words lesson is taught in. ' +
    'A sweet stall in front of the child, a little to the right: a wooden counter end-on under a big umbrella. On the left the town bus with its door open; behind, the shelter of the bus stop and the road; houses down both sides and across the road, flats over the roofs and a yard wall behind the child, so the stand is closed by the town all round. ' +
    'The people and what they do on each step are `mannerslife` (app/src/builders/mannerslife.js); `acts` is what they do, in step order. Where everything stands is `mannersPlan` in app/src/builders/manners-plan.js. ' +
    'WRITTEN BY tools/build/magicwords.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '-11.8 11.7 7', color: '#fff3e0', intensity: 2.25,
    _comment: 'Low and to the child\'s left, a little behind them: every person at the stand throws a clear dark shadow to the right and away, across the pale paving.',
  },
  light: { sky: '#e2e9ee', ground: '#a69c8c', intensity: 0.22 },
  fog: { color: '#d6dfe4', near: 34, far: 115 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0 0 -3.5', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const BUDGET = {
  distinctProps: 16,
  why:
    'Fifteen different models stand at the bus stand (the counter, its umbrella, a pot, lollipops and a sweet on it, the bus, the shelter, two kinds of house, flats, a yard wall, a street light, an auto, a bicycle and a post box) where a place is allowed four: ' +
    'a bus stand is known by its things, and with four it is an empty yard. The heaviest is the bicycle, at fourteen thousand triangles; the flats beyond the roofs are a few hundred each. ' +
    'Not in the checker\'s sum, because they are built and not placed: the five people (about 6,000 triangles each; a page shows two to five of them) and the lollipop in the hand.',
};

const font = await loadFont();
const tables = await loadTables();
/** The names hang a little higher than the plan has them: clear of the roof of the bus shelter, against the sky. */
const SIGN_UP = 0.38;
const lifted = (one) => ({ ...one, word: { ...one.word, y: one.word.y + SIGN_UP }, hindi: { ...one.hindi, y: one.hindi.y + SIGN_UP } });
const sign = Object.fromEntries(Object.entries(plan.signs).map(([where, one]) => [where, signs(font, lifted(one))]));

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = sign[each.where](key, each.word, each.hindi, each.colour);
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The magic words and good manners, at the bus stand of a small town by a sweet stall (app/stages/busadda.json), each one somebody DOING it. ' +
    '"Hello kids!": a girl and a boy wave. Then: the boy walks up and they wave hello to each other; the girl joins her hands and bows to the shopkeeper, who does the same; ' +
    'at the counter she holds out her hands and asks for a sweet, please; the shopkeeper hands a lollipop across, and she takes it and bows: thank you; ' +
    'a running boy bumps into her, she rocks back, and he joins his hands and bows: sorry; he comes from the bus shelter into two children chatting in his way, asks them to excuse him, they step aside and he walks through; ' +
    'four children stand in a line at the door of the bus, and one at a time the first climbs in and the rest move up; and all five wave goodbye. ' +
    'The name of each manner hangs over its scene in solid letters, with its Hindi on a card under it. ' +
    `What the people do on each step is \`acts\` in app/stages/${STAGE}.json ("${ACTS.join(' ')}"); they are app/src/builders/mannerslife.js. ` +
    'Words, layout and the place all come from tools/build/magicwords.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
