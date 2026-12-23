#!/usr/bin/env node
/**
 * The Lion and the Mouse (शेर और चूहा), acted on one plain page.
 *
 *   node tools/build/storylion.js    rewrites app/stages/sherchooha.json
 *                                    and app/lessons/eng-lkg-story-lion-mouse.json
 *
 * A warm cream page, one low round grassy stand close to the child, one round
 * tree for shade, a pale round of light behind; and on the stand two soft toy
 * animals with feelings on their faces, a big golden lion and a little grey
 * mouse. Nothing else is there. (It was a photographed jungle, app/stages/
 * girjungle.json, with the lion a tenth of the picture high and the mouse a
 * speck in the leaves.)
 *
 * The whole play is one object, `sherchooha` (app/src/builders/sherchooha.js),
 * that stays through all thirteen steps; what it does in each step, and at
 * which word in each of the four languages, is app/src/builders/
 * sherchooha-plan.js. This file says where the play stands, writes the words,
 * and keeps the lines and their clips as they were recorded.
 *
 * No hunter is ever seen: only the net. The lion's anger is a frown and a
 * puff of breath; he shows no teeth.
 *
 * The sheet asked for: "In a jungle, a tiny mouse bites through the net to
 * free the big lion", and the Hindi "कहानी: शेर और चूहा".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-lion-mouse';
const STAGE = 'sherchooha';
const round = (v) => Number(v.toFixed(3));

/** The one colour of the page. */
const PAGE = '#fff1d6';
/** The stand: where its middle is, how high its top, half its width and half its depth. */
const STAND = { z: -2.35, high: 0.55, wide: 2.35, deep: 1.15 };
/** How far right of the middle the play and its tree are set, so the picture is balanced with the word. */
const PLAY_X = 0.13;

/* ------------------------------------------------------- the words -- */

const BEATS = {
  hello: {
    key: 'Title', word: 'LION AND MOUSE', hindi: 'शेर और चूहा',
    say: { en: 'Hello kids! Let us hear a story. It is called The Lion and the Mouse.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है शेर और चूहा।' },
  },
  sleep: {
    key: 'Sleep', word: 'SLEEP', hindi: 'सोना',
    say: { en: 'One hot afternoon, a big lion was sleeping under a tree in the jungle.', hi: 'एक गर्म दोपहर, जंगल में एक बड़ा शेर पेड़ के नीचे सो रहा था।' },
  },
  mouse: {
    key: 'Mouse', word: 'MOUSE', hindi: 'चूहा',
    say: { en: 'A little mouse came out to play. He ran up and down, right over the lion!', hi: 'एक छोटा चूहा खेलने निकला। वह शेर के ऊपर इधर-उधर दौड़ने लगा!' },
  },
  angry: {
    key: 'Angry', word: 'ANGRY', hindi: 'गुस्सा',
    say: { en: 'The lion woke up. He was angry! He caught the little mouse with his big paw.', hi: 'शेर जाग गया। उसे गुस्सा आया! उसने अपने बड़े पंजे से छोटे चूहे को पकड़ लिया।' },
  },
  please: {
    key: 'Please', word: 'PLEASE', hindi: 'कृपया',
    say: { en: '"Please let me go," said the mouse. "One day, I will help you."', hi: 'चूहा बोला, "कृपया मुझे छोड़ दो। एक दिन मैं तुम्हारी मदद करूँगा।"' },
  },
  letgo: {
    key: 'LetGo', word: 'LET GO', hindi: 'छोड़ दिया',
    say: { en: 'The lion laughed. "How can a little mouse help me?" But he let the mouse go.', hi: 'शेर हँसा। "एक छोटा चूहा मेरी क्या मदद करेगा?" पर उसने चूहे को छोड़ दिया।' },
  },
  net: {
    key: 'Net', word: 'NET', hindi: 'जाल',
    say: { en: 'Some days later, a hunter\'s net fell on the lion. He was caught! He could not get out.', hi: 'कुछ दिन बाद, शेर पर शिकारी का जाल गिरा। शेर फँस गया! वह बाहर नहीं निकल पाया।' },
  },
  roar: {
    key: 'Roar', word: 'ROAR', hindi: 'दहाड़',
    say: { en: 'The lion roared and roared for help.', hi: 'शेर मदद के लिए ज़ोर-ज़ोर से दहाड़ने लगा।' },
  },
  help: {
    key: 'Help', word: 'HELP', hindi: 'मदद',
    say: { en: 'The little mouse heard him. He ran to the lion and said, "I will help you!"', hi: 'छोटे चूहे ने उसकी आवाज़ सुनी। वह दौड़कर शेर के पास आया और बोला, "मैं तुम्हारी मदद करूँगा!"' },
  },
  bite: {
    key: 'Bite', word: 'BITE', hindi: 'कुतरना',
    say: { en: 'He bit the ropes with his sharp teeth. Snip, snip, snip! He made a big hole.', hi: 'उसने अपने तेज़ दाँतों से रस्सियाँ कुतर दीं। कट, कट, कट! उसने एक बड़ा छेद बना दिया।' },
  },
  free: {
    key: 'Free', word: 'FREE', hindi: 'आज़ाद',
    say: { en: 'The lion came out of the net. He was free!', hi: 'शेर जाल से बाहर आ गया। वह आज़ाद हो गया!' },
  },
  friends: {
    key: 'Friends', word: 'FRIENDS', hindi: 'दोस्त',
    say: { en: '"Thank you, little friend!" said the lion. From that day, they were good friends.', hi: 'शेर बोला, "धन्यवाद, छोटे दोस्त!" उस दिन से वे अच्छे दोस्त बन गए।' },
  },
  moral: {
    key: 'Moral', word: 'BE KIND', hindi: 'दयालु बनो',
    say: { en: 'Be kind to everyone. No one is too small to help. A kindness is never wasted.', hi: 'सब पर दया करो। कोई भी मदद करने के लिए छोटा नहीं होता। भलाई कभी बेकार नहीं जाती।' },
  },
};

/** How long each step stays up, in ms: never shorter than it was, so every clip and every action has its time. */
const LENGTH = { hello: 9000, sleep: 8000, mouse: 9500, angry: 10000, please: 8500, letgo: 10000, net: 10500, roar: 7500, help: 10000, bite: 10500, free: 8000, friends: 10000, moral: 10500 };

/** One ink for every word, one height, one place: high on the right, clear of the tree and of both animals. */
const INK = '#2c4f86';
const WORD = { x: 2.08, y: 2.84, hindi: 2.42, z: -2.85, tall: 0.31, widest: 2.2, deep: 0.03 };

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** A step's word: solid letters, and its Hindi under them in the same ink. */
function word(beat) {
  const parts = beat.word.split(' ');
  const wide = (one) => 1 / letterHeight(font, one, Infinity, 1);
  const GAP = 0.5;
  const perMetre = parts.reduce((sum, one) => sum + wide(one), 0) + GAP * (parts.length - 1);
  const height = Math.min(WORD.tall, Math.floor((WORD.widest / perMetre) * 100) / 100);
  let left = WORD.x - (perMetre * height) / 2;
  const made = parts.map((one, i) => {
    const width = wide(one) * height;
    const spot = [round(left + width / 2), WORD.y, WORD.z];
    left += width + GAP * height;
    return {
      id: parts.length > 1 ? `word${beat.key}${i + 1}` : `word${beat.key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: one, height, depth: WORD.deep, drop: 0, color: INK, float: false, shadow: false, spacing: 0.1, halo: 0 },
      position: at(...spot),
    };
  });
  made.push({
    id: `hindi${beat.key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: beat.hindi, height: 0.4, bare: true, ink: INK },
    position: at(WORD.x, WORD.hindi, WORD.z),
  });
  objects.push(...made);
  return made.map((one) => one.id);
}

/* ------------------------------------------------------- the lesson -- */

const PLAY = {
  id: 'play', build: 'sherchooha', contact: false,
  params: { lion: 0.96, mouse: 1.12 },
  position: at(PLAY_X, STAND.high, STAND.z),
  sound: 'bigroar.mp3',
};
objects.push(PLAY);
for (const [name, beat] of Object.entries(BEATS)) step(beat.say, LENGTH[name], { show: [...word(beat), PLAY.id] });

const stage = {
  id: STAGE,
  _comment:
    'The place of The Lion and the Mouse: a plain warm page, one low round grassy stand close to the child and one round tree on it. ' +
    'The lion, the mouse, the net and the pale round of light behind them are the lesson\'s. WRITTEN BY tools/build/storylion.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5 },
  sun: { position: '-2.2 8 5', color: '#fff4e0', intensity: 1.0, _comment: 'High and in front, a little from the left: both faces are lit, and a soft shadow falls behind them.' },
  light: { sky: '#ffffff', ground: '#f6e2c0', intensity: 0.6 },
  shadows: true,
  shadow: { extent: 7, mapSize: 2048, centre: at(0, 0.5, STAND.z), contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a6a3a', strength: 0.25 } },
    { build: 'sherstand', position: at(0, 0, STAND.z), contact: false, params: { wide: STAND.wide, deep: STAND.deep, high: STAND.high, tree: { x: round(-1.5 + PLAY_X), y: 0, z: -0.6 } }, _comment: 'The stand and its one tree.' },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Lion and the Mouse, acted on one plain page by two soft toy animals who stay through all thirteen steps (`sherchooha`; its score, timed to the words in each language, is app/src/builders/sherchooha-plan.js). ' +
    'The lion falls asleep under his tree; the mouse runs up his back, over his mane and down his nose; the lion wakes, frowns, and lays a big paw over him; the mouse begs, and a thought shows a tiny mouse helping a lion; the lion laughs and lifts his paw. ' +
    'The light goes down and up for "some days later"; a net drops from the tree (no hunter is seen); he pushes, he roars twice; the mouse hears, runs in, and bites three ropes at "Snip, snip, snip!"; a hole opens, the lion steps out and stretches, bows his head in thanks, and the mouse rides on his mane; they sit side by side in golden light. ' +
    'One word a step in one place, solid letters with the Hindi under them. Covers the sheet\'s "Story: The Lion and the Mouse" and the Hindi "कहानी: शेर और चूहा".',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
