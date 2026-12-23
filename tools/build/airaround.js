#!/usr/bin/env node
/**
 * Lay out "Air around us" as a little play on one page of soft sky.
 *
 *   node tools/build/airaround.js   writes app/stages/hawaangan.json
 *                                   and app/lessons/evs-ukg-air-around-us.json
 *
 * The lesson was first told at salt pans on a windy coast (namakkhet): huts,
 * palms, a neem, far windmills, and in the middle of it a wind sock sixty
 * pixels long and clothes that were bars of colour. A child asked "what does
 * the wind do?" must see one thing being moved, big, and nothing else.
 *
 * So there is one page of sky (`studio`), one low green stand close to the
 * child with a pale round of light behind it, and one girl with two plaits
 * and a scarf. The voice says "we cannot see air", so air is never drawn. It
 * is seen by what it moves, and it always goes from the child's left to the
 * right: her plaits and scarf stream when it blows and hang when it stops.
 * She and everything she plays with are app/src/builders/hawakhel.js, which
 * also has the second of every word in each of the four recordings.
 *
 * The names: one place, on the left beside her head, solid letters all of
 * one height with the Hindi on a card under them. The wind blows away from
 * them, so nothing ever crosses them. They are drawn by `hawakhel` too,
 * because a name comes when it is said, and that is not the same second in
 * the four languages.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (evs-ukg-air-around-us-s04.mp3): adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-ukg-air-around-us';
const STAGE = 'hawaangan';
/** The one colour of the page. */
const PAGE = '#bfe4fa';

/** The steps, in order: what the play does (`act`), the name that comes up, and what is said. */
const STEPS = [
  {
    act: 'hello', word: 'AIR', hindi: 'हवा', colour: '#1f5fd0', length: 11500,
    say: { en: 'Hello kids! Can you feel the breeze? Today we will learn about the air around us.', hi: 'नमस्ते बच्चो! क्या तुम्हें हवा महसूस हो रही है? आज हम अपने आसपास की हवा के बारे में सीखेंगे।' },
  },
  {
    act: 'sock', word: 'WIND', hindi: 'बहती हवा', colour: '#0f8f96', length: 13000,
    say: { en: 'We cannot see air, but we can feel it. Moving air is called wind. Look, the wind fills the wind sock!', hi: 'हवा हमें दिखती नहीं, पर हम उसे महसूस कर सकते हैं। बहती हुई हवा को पवन कहते हैं। देखो, हवा ने कपड़े की इस नली को भर दिया!' },
  },
  {
    act: 'kite', word: 'KITE', hindi: 'पतंग', colour: '#e02d55', length: 8500,
    say: { en: 'The wind lifts the kite up, up, high in the sky!', hi: 'हवा पतंग को ऊपर, ऊपर, आसमान में ऊँचा उठाती है!' },
  },
  {
    act: 'pinwheel', word: 'PINWHEEL', hindi: 'फिरकी', colour: '#e8590c', length: 8000,
    say: { en: 'The wind turns the pinwheel round and round.', hi: 'हवा फिरकी को गोल-गोल घुमाती है।' },
  },
  {
    act: 'clothes', word: 'CLOTHES', hindi: 'कपड़े', colour: '#7a3fc0', length: 9500,
    say: { en: 'The wind flaps the wet clothes on the line, and helps them dry.', hi: 'हवा रस्सी पर टँगे गीले कपड़ों को लहराती है और उन्हें सुखाती है।' },
  },
  {
    act: 'leaves', word: 'LEAVES', hindi: 'पत्ते', colour: '#2f8f3a', length: 8500,
    say: { en: 'Whoosh! The wind blows the leaves. See them fly and dance!', hi: 'सर्र! हवा पत्तों को उड़ाती है। देखो, वे उड़ते और नाचते हैं!' },
  },
  {
    act: 'windmill', word: 'WINDMILL', hindi: 'पवनचक्की', colour: '#4a56c0', length: 10000,
    say: { en: 'Far away, the strong wind turns the big windmills. They make electricity for us.', hi: 'दूर, तेज़ हवा बड़ी पवनचक्कियों को घुमाती है। वे हमारे लिए बिजली बनाती हैं।' },
  },
  {
    act: 'sailboat', word: 'SAILBOAT', hindi: 'पाल वाली नाव', colour: '#d2402a', length: 9000,
    say: { en: 'The wind pushes the sail, and the boat moves on the water.', hi: 'हवा पाल को धकेलती है, और नाव पानी पर चलती है।' },
  },
  {
    act: 'balloon', word: 'BALLOON', hindi: 'गुब्बारा', colour: '#d9234a', length: 10000,
    say: { en: 'We blow air into a balloon. Look, it gets bigger and bigger!', hi: 'हम गुब्बारे में हवा भरते हैं। देखो, यह बड़ा और बड़ा होता जा रहा है!' },
  },
  {
    act: 'breathe', word: 'BREATHE', hindi: 'साँस', colour: '#0f8a4a', length: 10500,
    say: { en: 'We breathe air in, and breathe air out. We need air to live!', hi: 'हम साँस में हवा अंदर लेते हैं, और बाहर छोड़ते हैं। जीने के लिए हमें हवा चाहिए!' },
  },
  {
    act: 'bye', word: 'AIR', hindi: 'हवा', colour: '#1f5fd0', length: 9000,
    say: { en: 'We cannot see air, but it is all around us. Air is everywhere!', hi: 'हवा दिखती नहीं, पर वह हमारे चारों ओर है। हवा हर जगह है!' },
  },
];

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page "Air around us" is played on: one soft sky blue all round, and nothing in it (app/src/builders/studio.js). ' +
    'The lesson draws the rest itself (app/src/builders/hawakhel.js): a low green stand close to the child, a pale round of light behind it, one girl, and each thing the wind moves as it is named. ' +
    'The child is not moved. The sun is in front of her, high and a little to the left, so her face is in the light and a short shadow falls behind her on the stand. ' +
    'WRITTEN BY tools/build/airaround.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.32, _comment: 'Low: it is kept for a little shine on round things; the page is all that is seen.' },
  sun: { position: '-3.5 8 6.5', color: '#fff4e2', intensity: 1.35 },
  light: { sky: '#fffaf0', ground: '#e8f4dc', intensity: 0.45 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0.4 -2.6', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#4f7a96', strength: 0, floor: 0.1 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const tables = await loadTables();
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'airPlay', build: 'hawakhel', contact: false, position: '0 0 0',
  params: {
    acts: STEPS.map((s) => s.act).join(' '),
    words: STEPS.map((s) => s.word).join('|'),
    // A space at each end keeps the card's edge off the first and last letters.
    hindi: STEPS.map((s) => ` ${s.hindi} `).join('|'),
    colours: STEPS.map((s) => s.colour).join(' '),
  },
};
for (const each of STEPS) step(each.say, each.length, { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Air around us, as a little play on one page of soft sky (app/src/builders/hawakhel.js): a low green stand, a pale round of light, and one girl with two plaits and a scarf. ' +
    'Air cannot be seen and is never drawn; it is seen by what it moves, always from the child\'s left to the right. ' +
    '1: she shuts her eyes, the breeze lifts her plaits and scarf, she opens her arms; AIR. 2: she looks about and sees nothing, then feels it; WIND; the limp wind sock fills and stands straight out. ' +
    '3: the kite lifts off and climbs in three. 4: the pinwheel in her hand starts, then spins fast. 5: wet clothes drip; they flap; the drips stop and the colours come up bright. ' +
    '6: a gust takes a heap of leaves, which whirl round her while she turns. 7: far windmills turn, a light runs down the wire and the windows of a house light up. ' +
    '8: the sail fills and the boat, with her in it, glides to the right. 9: three puffs into a balloon, bigger each time. 10: her chest fills and falls and her breath sends a feather off, twice; a hand on her heart. ' +
    '11: everything together in the one wind; AIR. What must fall on a word falls on it in each of the four recordings (CUES in hawakhel.js). ' +
    'Words, names and the place all come from tools/build/airaround.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
