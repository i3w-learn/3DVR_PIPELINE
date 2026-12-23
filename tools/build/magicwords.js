#!/usr/bin/env node
/**
 * Lay the magic words lesson out as small acted scenes (जादुई शब्द).
 *
 *   node tools/build/magicwords.js     writes app/stages/jadumanch.json
 *                                      and app/lessons/eng-nur-magic-words.json
 *
 * One plain soft lilac page, one low wide stand close to the child, and on
 * it only the people of each little scene and the one thing it needs. A
 * little girl is in every scene: she waves hello to a friend, says namaste to
 * a grandfather, asks a sweet seller for one laddoo, please, and thanks him;
 * bumps into her friend, says sorry and picks up his blocks; asks two
 * grown-ups to excuse her, and they let her through; waits her turn in a line
 * for a glass of water; and at the end does each gesture again as its word is
 * said, and everyone waves.
 *
 * What happens is app/src/builders/jadushabd.js; the people are jadu-folk.js.
 * The words that are hung, and WHEN each thing is said in each language, are
 * here.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (eng-nur-magic-words-s04.mp3): adding or moving a step means recording
 * again from that step on.
 *
 * (The lesson used to be taught at a town bus stand. That place is still in
 * the app: app/stages/busadda.json, mannerslife.js and manners-plan.js.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-nur-magic-words';
const STAGE = 'jadumanch';
const PLAY = 'magicPlay';

const COLOURS = {
  title: '#8a3fc0', hello: '#e8590c', namaste: '#c2255c', please: '#2b8a3e', thanks: '#1971c2', sorry: '#6741d9', excuse: '#0b7f86', turn: '#c9480f',
};

/** The steps, in order: what happens, the word that is hung with its Hindi, how long it lasts at least, what is said. */
const STEPS = [
  {
    act: 'hello', word: 'MAGIC WORDS', hindi: 'जादुई शब्द', color: COLOURS.title, length: 7000,
    say: { en: 'Hello kids! Today we will learn the magic words.', hi: 'नमस्ते बच्चो! आज हम जादुई शब्द सीखेंगे।' },
  },
  {
    act: 'hi', word: 'HELLO', hindi: 'हैलो', color: COLOURS.hello, length: 8500,
    say: { en: 'When we meet a friend, we wave and say hello!', hi: 'जब हम किसी दोस्त से मिलते हैं, तो हाथ हिलाकर हैलो कहते हैं!' },
  },
  {
    act: 'namaste', word: 'NAMASTE', hindi: 'नमस्ते', color: COLOURS.namaste, length: 8000,
    say: { en: 'When we meet an elder, we join our hands and say namaste.', hi: 'जब हम किसी बड़े से मिलते हैं, तो हाथ जोड़कर नमस्ते कहते हैं।' },
  },
  {
    act: 'please', word: 'PLEASE', hindi: 'कृपया', color: COLOURS.please, length: 8500,
    say: { en: 'When we ask for something, we say please. One sweet, please!', hi: 'जब हमें कुछ चाहिए, तो हम कृपया कहते हैं। कृपया एक टॉफ़ी दीजिए!' },
  },
  {
    act: 'thanks', word: 'THANK YOU', hindi: 'धन्यवाद', color: COLOURS.thanks, length: 8000,
    say: { en: 'When someone gives us something, we say thank you.', hi: 'जब कोई हमें कुछ देता है, तो हम धन्यवाद कहते हैं।' },
  },
  {
    act: 'sorry', word: 'SORRY', hindi: 'माफ़ कीजिए', color: COLOURS.sorry, length: 9500,
    say: { en: 'Oops! When we bump into someone by mistake, we say sorry.', hi: 'अरे! जब गलती से किसी को धक्का लग जाए, तो हम कहते हैं — माफ़ कीजिए।' },
  },
  {
    act: 'excuse', word: 'EXCUSE ME', hindi: 'ज़रा रास्ता दीजिए', color: COLOURS.excuse, length: 9000,
    say: { en: 'When we want to pass, we say excuse me.', hi: 'जब हमें आगे जाना हो, तो हम कहते हैं — ज़रा रास्ता दीजिए।' },
  },
  {
    act: 'turn', word: 'WAIT', hindi: 'अपनी बारी', color: COLOURS.turn, length: 11000,
    say: { en: 'We stand in a line and wait for our turn.', hi: 'हम लाइन में खड़े होकर अपनी बारी का इंतज़ार करते हैं।' },
  },
  {
    act: 'bye', word: 'MAGIC WORDS', hindi: 'जादुई शब्द', color: COLOURS.title, length: 10000,
    say: { en: 'Hello, namaste, please, thank you, sorry. Magic words make everyone happy!', hi: 'हैलो, नमस्ते, कृपया, धन्यवाद, माफ़ कीजिए। जादुई शब्द सबको खुश कर देते हैं!' },
  },
];

/**
 * When things are said, in seconds from the start of the step's clip, in each
 * language (read off the clips with loudness.py). `word` is when the word is
 * hung. The rest is what each act waits for:
 *
 *   hello    `hi` "Hello kids"; `magic` "the magic words"
 *   hi       `friend` "meet a friend"; `wave` "we wave"; `hello`
 *   namaste  `elder` "meet an elder"; `join` "join our hands"; `namaste`
 *   please   `ask` "ask for something"; `please` "we say please"; `one` "One sweet"; `again` the second please
 *   thanks   `gives` "gives us something"; `thanks` "thank you"
 *   sorry    `oops`; `mistake` "by mistake"; `sorry`
 *   excuse   `pass` "want to pass"; `excuse` "excuse me"
 *   turn     `line` "stand in a line"; `wait` "wait for our turn"
 *   bye      `names` the five words; `happy` "make everyone happy"
 */
const WHEN = {
  hello: { en: { hi: 0.45, magic: 2.4 }, hi: { hi: 0.3, magic: 1.95 }, mr: { hi: 0.2, magic: 2.15 }, or: { hi: 0.3, magic: 3.25 } },
  hi: {
    en: { friend: 1.15, wave: 1.85, hello: 3.0 }, hi: { friend: 1.05, wave: 2.75, hello: 3.77 },
    mr: { friend: 0.3, wave: 1.55, hello: 2.37 }, or: { friend: 0.4, wave: 1.68, hello: 2.45 },
  },
  namaste: {
    en: { elder: 1.1, join: 1.85, namaste: 3.3 }, hi: { elder: 1.05, join: 2.62, namaste: 3.48 },
    mr: { elder: 0.3, join: 2.05, namaste: 3.27 }, or: { elder: 0.4, join: 2.05, namaste: 2.65 },
  },
  please: {
    en: { ask: 0.75, please: 3.95, one: 5.12, again: 5.95 }, hi: { ask: 0.6, please: 2.48, one: 4.4, again: 3.75 },
    mr: { ask: 0.3, please: 1.95, one: 4.33, again: 3.65 }, or: { ask: 0.4, please: 2.15, one: 4.45, again: 3.55 },
  },
  thanks: {
    en: { gives: 1.05, thanks: 2.35 }, hi: { gives: 1.15, thanks: 2.8 }, mr: { gives: 0.9, thanks: 2.48 }, or: { gives: 1.0, thanks: 2.55 },
  },
  sorry: {
    en: { oops: 0.47, mistake: 2.3, sorry: 3.3 }, hi: { oops: 0.3, mistake: 1.25, sorry: 4.67 },
    mr: { oops: 0.2, mistake: 1.3, sorry: 3.55 }, or: { oops: 0.3, mistake: 1.25, sorry: 3.9 },
  },
  excuse: { en: { pass: 1.2, excuse: 2.75 }, hi: { pass: 0.9, excuse: 3.6 }, mr: { pass: 0.3, excuse: 2.85 }, or: { pass: 0.5, excuse: 3.0 } },
  turn: { en: { line: 0.75, wait: 1.95 }, hi: { line: 0.35, wait: 2.2 }, mr: { line: 0.4, wait: 2.0 }, or: { line: 0.8, wait: 2.2 } },
  bye: {
    en: { names: [0.45, 0.9, 1.55, 2.15, 2.9], happy: 4.88 }, hi: { names: [0.3, 0.93, 1.82, 2.55, 3.1], happy: 5.05 },
    mr: { names: [0.23, 0.88, 2.27, 3.1, 4.08], happy: 6.4 }, or: { names: [0.33, 0.88, 1.95, 2.95, 3.65], happy: 5.3 },
  },
};
/** The word is hung as it is said: which of the moments above that is. */
const HUNG = { hello: 'magic', hi: 'hello', namaste: 'namaste', please: 'please', thanks: 'thanks', sorry: 'sorry', excuse: 'excuse', turn: 'wait' };
for (const [act, key] of Object.entries(HUNG)) for (const at of Object.values(WHEN[act])) at.word = Math.max(0, at[key] - 0.08);

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the magic words are shown on: one soft lilac all round, overhead and underfoot, and nothing in it. The lesson stands one low wide stand in front of the child. ' +
    'Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/magicwords.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.32, _comment: 'Low: it is kept for a little shine on the round heads; a bright sky washes the colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff6e8', intensity: 1.15, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each body throws a short shadow back and to the right.' },
  light: { sky: '#fffdff', ground: '#e8e0f0', intensity: 0.55 },
  shadows: true,
  shadow: { extent: 4, mapSize: 3072, centre: '0 0 -2.1', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#e3d8f5', shade: '#5a4a7a', strength: 0 } },
  ],
};

/* ------------------------------------------------------ the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) step(each.say, each.length, { show: [PLAY] });

const plan = {
  steps: STEPS.map(({ act, word, hindi, color }, i) => ({ act, word, hindi, color, length: steps[i].duration, at: WHEN[act] })),
  // The five words of the last line, in the order they are said.
  row: STEPS.filter(({ act }) => ['hi', 'namaste', 'please', 'thanks', 'sorry'].includes(act)).map(({ word, hindi, color }) => ({ word, hindi, color })),
};
const objects = [{ id: PLAY, build: 'jadushabd', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The magic words as small acted scenes on a plain soft lilac page (app/stages/jadumanch.json): one low wide stand, and on it only the people of the scene and the one thing it needs. The same little girl is in every one. ' +
    'Hello: a friend walks in and both wave. Namaste: a grandfather comes slowly with his stick; she joins her palms and bows, and he raises a hand in blessing. Please: at the sweet seller\'s tray she holds out an open hand, then one finger, and he picks up one laddoo. Thank you: he puts it in her two hands; she holds it to her chest and bows. ' +
    'Sorry: she bumps into her friend and his three blocks fall; hand to the mouth, hand to the chest, and she picks them up and gives them back. Excuse me: two grown-ups fill the way; she raises a hand, they smile and step apart, and she walks through between them. Wait: three children stand in a line at a water cart; she goes to the end of it, and gets her glass when it is her turn. ' +
    'Last, she does each gesture again as its word lights over her, and everyone comes in and waves. Each time a magic word is spoken soft sparkles rise from her and the other person beams. ' +
    'What happens is app/src/builders/jadushabd.js (with jadu-folk.js); the words, and when the voice says each thing in each language (WHEN), come from tools/build/magicwords.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} prop`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
