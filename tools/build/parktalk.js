#!/usr/bin/env node
/**
 * Lay the picture talk lesson out: a toy park to look at and talk about.
 *
 *   node tools/build/parktalk.js   writes app/stages/chitrapark.json
 *                                  and app/lessons/eng-lkg-picture-talk-park.json
 *
 * One plain page of soft sky colour, one low stand, and on it a whole park as
 * one small toy model: a swing, a slide, a seesaw, a fountain, an ice cream
 * cart, a lady with a dog, a gardener and two children with a kite. A child
 * stands at its front corner. Every step asks and answers: at "What do you
 * see?" she shades her eyes and a soft light drifts over the park and comes
 * to rest on one thing; at "I see a ..." that thing comes to the front, big,
 * and does what the voice says; then it goes home.
 *
 * What happens is app/src/builders/parkpicture.js; the people are
 * parkpicture-folk.js and the things parkpicture-things.js. The words that
 * stand over each thing, and WHEN each thing is said in each language, are here.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (eng-lkg-picture-talk-park-s04.mp3): adding or moving a step means
 * recording again from that step on.
 *
 * (The lesson used to be taught in a busy city park. That place is still in
 * the app: app/stages/shaharpark.json, parktalk.js and park-plan.js.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-picture-talk-park';
const STAGE = 'chitrapark';
const PLAY = 'parkPicture';

/** The steps, in order: what happens, the name that stands, how long it lasts at least, what is said. */
const STEPS = [
  {
    act: 'hello', word: 'PARK', hindi: 'पार्क', color: '#6b3fb0', length: 10500,
    say: { en: 'Hello kids! We are in the park. Let\'s look and talk. What do you see?', hi: 'नमस्ते बच्चो! हम पार्क में हैं। चलो देखें और बात करें। तुम्हें क्या दिखता है?' },
  },
  {
    act: 'swing', word: 'SWING', hindi: 'झूला', color: '#d6336c', length: 11000,
    say: { en: 'What do you see? I see a swing. The girl swings high, up and back!', hi: 'तुम्हें क्या दिखता है? मुझे झूला दिखता है। लड़की ऊँचा झूला झूल रही है, आगे और पीछे!' },
  },
  {
    act: 'slide', word: 'SLIDE', hindi: 'फिसलपट्टी', color: '#e0482a', length: 11500,
    say: { en: 'What do you see? I see a slide. The boy climbs up, and whoosh, down he goes!', hi: 'तुम्हें क्या दिखता है? मुझे फिसलपट्टी दिखती है। लड़का ऊपर चढ़ता है, और सर्र से नीचे फिसलता है!' },
  },
  {
    act: 'seesaw', word: 'SEESAW', hindi: 'सी-सॉ', color: '#7a45c9', length: 9500,
    say: { en: 'What do you see? I see a seesaw. Up and down, up and down!', hi: 'तुम्हें क्या दिखता है? मुझे सी-सॉ दिखता है। ऊपर-नीचे, ऊपर-नीचे!' },
  },
  {
    act: 'fountain', word: 'FOUNTAIN', hindi: 'फव्वारा', color: '#1579c4', length: 10500,
    say: { en: 'What do you see? I see a fountain. The water goes up, and falls down. Splash!', hi: 'तुम्हें क्या दिखता है? मुझे फव्वारा दिखता है। पानी ऊपर जाता है, और नीचे गिरता है। छपाक!' },
  },
  {
    act: 'icecream', word: 'ICE CREAM', hindi: 'आइसक्रीम', color: '#d9337a', length: 12000,
    say: { en: 'What do you see? I see an ice cream cart. The boy gets an ice cream. Yummy!', hi: 'तुम्हें क्या दिखता है? मुझे आइसक्रीम की गाड़ी दिखती है। लड़के को आइसक्रीम मिलती है। वाह, मज़ेदार!' },
  },
  {
    act: 'dog', word: 'DOG', hindi: 'कुत्ता', color: '#c2620c', length: 12000,
    say: { en: 'What do you see? I see a dog on a lead. The lady takes her dog for a walk.', hi: 'तुम्हें क्या दिखता है? मुझे पट्टे से बँधा कुत्ता दिखता है। दीदी अपने कुत्ते को सैर करा रही हैं।' },
  },
  {
    act: 'gardener', word: 'GARDENER', hindi: 'माली', color: '#1f8f4d', length: 10500,
    say: { en: 'What do you see? I see a gardener. She waters the flowers.', hi: 'तुम्हें क्या दिखता है? मुझे माली दीदी दिखती हैं। वे फूलों को पानी दे रही हैं।' },
  },
  {
    act: 'kite', word: 'KITE', hindi: 'पतंग', color: '#d63a2a', length: 11000,
    say: { en: 'What do you see? I see a kite. The children fly the kite high in the sky!', hi: 'तुम्हें क्या दिखता है? मुझे पतंग दिखती है। बच्चे आसमान में ऊँची पतंग उड़ा रहे हैं!' },
  },
  {
    act: 'bye', word: 'PARK', hindi: 'पार्क', color: '#6b3fb0', length: 14500,
    say: {
      en: 'Swing, slide, seesaw, fountain, ice cream, dog, gardener and kite. What a happy park! Bye bye, kids!',
      hi: 'झूला, फिसलपट्टी, सी-सॉ, फव्वारा, आइसक्रीम, कुत्ता, माली और पतंग। कितना खुशियों भरा पार्क! बाय-बाय, बच्चो!',
    },
  },
];

/**
 * When things are said, in seconds from the start of the step's clip, in each
 * language (read off the clips with loudness.py). `see` is "I see"; `word` is
 * the thing's name, when it is hung; `done` is when the act has been seen and
 * the child claps. The rest is what each act waits for:
 *
 *   hello     `park` "in the park"; `ask` "What do you see?"
 *   swing     `go` "swings"; `swings` the top of each swing: forward, back, forward ...
 *   slide     `climb` "climbs up"; `whoosh`; `ride` how long he slides ("down he goes")
 *   seesaw    `tips` up, down, up, down
 *   fountain  `up`; `fall` "falls down"; `splash`
 *   icecream  `give` "the boy"; `take` "gets an ice cream"; `yum`
 *   dog       `lady`; `walk` "for a walk"
 *   gardener  `water` "she waters"
 *   kite      `fly`; `high`
 *   bye       `names` the eight; `happy` "What a happy park"; `bye`
 *
 * The Marathi clip of the seesaw stops after "I see a seesaw": "up and down,
 * up and down" is written but not heard, so there the tips come at an easy
 * pace after the voice.
 */
const WHEN = {
  hello: {
    en: { park: 1.75, word: 2.1, ask: 4.85 }, hi: { park: 1.85, word: 1.95, ask: 5.15 },
    mr: { park: 1.95, word: 2.1, ask: 6.0 }, or: { park: 2.35, word: 2.55, ask: 6.45 },
  },
  swing: {
    en: { see: 1.27, word: 1.65, go: 2.5, swings: [2.98, 4.2], done: 6.6 }, hi: { see: 2.05, word: 2.6, go: 4.2, swings: [4.75, 5.55, 6.35, 7.1], done: 8.0 },
    mr: { see: 1.88, word: 2.27, go: 3.75, swings: [4.25, 4.85, 5.4, 6.05], done: 7.4 }, or: { see: 2.08, word: 2.65, go: 4.2, swings: [4.75, 5.65, 6.6, 7.45], done: 8.3 },
  },
  slide: {
    en: { see: 1.45, word: 1.85, climb: 2.75, whoosh: 4.15, ride: 1.1, done: 5.7 }, hi: { see: 1.7, word: 2.45, climb: 4.2, whoosh: 6.0, ride: 1.4, done: 7.9 },
    mr: { see: 1.93, word: 2.48, climb: 4.2, whoosh: 5.8, ride: 1.35, done: 7.6 }, or: { see: 2.02, word: 2.65, climb: 4.35, whoosh: 6.28, ride: 1.4, done: 8.1 },
  },
  seesaw: {
    en: { see: 1.5, word: 1.8, tips: [2.92, 3.4, 3.95, 4.4], done: 6.2 }, hi: { see: 1.77, word: 2.5, tips: [4.1, 4.6, 5.22, 5.7], done: 6.9 },
    mr: { see: 1.95, word: 2.42, tips: [3.8, 4.5, 5.2, 5.9], done: 6.9 }, or: { see: 1.98, word: 2.6, tips: [3.95, 4.45, 4.95, 5.45], done: 6.9 },
  },
  fountain: {
    en: { see: 1.43, word: 1.85, up: 3.05, fall: 4.1, splash: 5.12, done: 6.6 }, hi: { see: 2.25, word: 2.9, up: 5.0, fall: 6.25, splash: 7.62, done: 8.3 },
    mr: { see: 2.0, word: 2.42, up: 3.95, fall: 5.15, splash: 6.5, done: 7.6 }, or: { see: 2.02, word: 2.8, up: 4.7, fall: 6.05, splash: 6.95, done: 8.0 },
  },
  icecream: {
    en: { see: 1.23, word: 1.6, give: 2.9, take: 3.95, yum: 5.05, done: 7.4 }, hi: { see: 2.38, word: 2.75, give: 4.75, take: 6.05, yum: 8.1, done: 9.6 },
    mr: { see: 1.98, word: 2.38, give: 4.7, take: 5.75, yum: 6.9, done: 8.8 }, or: { see: 2.12, word: 3.0, give: 5.1, take: 6.2, yum: 7.5, done: 9.4 },
  },
  dog: {
    en: { see: 1.5, word: 1.85, lady: 3.33, walk: 4.7, done: 20 }, hi: { see: 1.77, word: 2.95, lady: 4.35, walk: 5.95, done: 20 },
    mr: { see: 1.95, word: 3.2, lady: 5.55, walk: 7.08, done: 20 }, or: { see: 2.23, word: 3.9, lady: 5.45, walk: 7.2, done: 20 },
  },
  gardener: {
    en: { see: 1.52, word: 1.95, water: 3.2, done: 6.2 }, hi: { see: 1.77, word: 2.5, water: 5.1, done: 7.9 },
    mr: { see: 1.95, word: 2.35, water: 5.0, done: 7.8 }, or: { see: 2.1, word: 2.7, water: 4.7, done: 7.6 },
  },
  kite: {
    en: { see: 1.45, word: 1.85, fly: 2.85, high: 4.15, done: 20 }, hi: { see: 2.77, word: 3.15, fly: 4.6, high: 5.45, done: 20 },
    mr: { see: 2.15, word: 2.55, fly: 4.0, high: 5.35, done: 20 }, or: { see: 1.98, word: 2.65, fly: 3.95, high: 5.2, done: 20 },
  },
  bye: {
    en: { names: [0.92, 1.5, 2.2, 2.88, 3.5, 4.28, 4.88, 5.64], happy: 6.72, word: 7.2, bye: 7.8 },
    hi: { names: [0.3, 1.18, 2.17, 2.9, 3.85, 4.72, 5.25, 6.2], happy: 7.2, word: 8.1, bye: 8.97 },
    mr: { names: [0.33, 1.25, 2.5, 3.33, 4.38, 5.45, 6.38, 7.6], happy: 8.55, word: 9.3, bye: 9.97 },
    or: { names: [0.33, 1.0, 1.73, 2.77, 3.65, 4.7, 5.53, 6.25], happy: 7.05, word: 8.0, bye: 8.85 },
  },
};

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the toy park is shown on: one soft sky colour all round, overhead and underfoot, and nothing in it. The lesson stands one low stand in front of the child, with the whole park on it as a small model. ' +
    'Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/parktalk.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.32, _comment: 'Low: it is kept for a little shine on the round heads; a bright sky washes the colours out.' },
  sun: { position: '-4 8 6', color: '#fff6e8', intensity: 1.25, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each thing throws a short shadow back and to the right.' },
  light: { sky: '#fbfdff', ground: '#dfe6ee', intensity: 0.6 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -2.8', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#cbe6f7', shade: '#3f5a7a', strength: 0 } },
  ],
};

/* ------------------------------------------------------ the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) step(each.say, each.length, { show: [PLAY] });

const plan = { steps: STEPS.map(({ act, word, hindi, color }, i) => ({ act, word, hindi, color, last: steps[i].duration / 1000, at: WHEN[act] })) };
const objects = [{ id: PLAY, build: 'parkpicture', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Picture talk with a toy park on one plain page of sky colour (app/stages/chitrapark.json): a round of green with eight things on it, and a child at its front corner. Every step has two beats. "What do you see?": the whole park is there, the child shades her eyes, and a soft light drifts over it and comes to rest on one thing, which hops. "I see a ...": that thing comes to the front, big, the park slides back and pales, its name stands over it, and it does what the voice says; then it goes home and the park is whole again. ' +
    'SWING: the girl swings up and back, her hair flying. SLIDE: the boy climbs the ladder rung by rung and slides down, arms up. SEESAW: up and down, up and down. FOUNTAIN: the water goes up, falls, and splashes. ICE CREAM: the seller hands a cone over the cart; the boy licks it and rubs his tummy. DOG: a lady walks her dog across on its lead; it stops to sniff a flower. GARDENER: she waters the drooping flowers and they open one by one. KITE: the children run and it climbs to the top of the picture. ' +
    'Last, each of the eight lights and hops as it is named, everything moves together, and everybody waves. ' +
    'What happens is app/src/builders/parkpicture.js (with parkpicture-folk.js and parkpicture-things.js); the words, and when the voice says each thing in each language (WHEN), come from tools/build/parktalk.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} prop`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
