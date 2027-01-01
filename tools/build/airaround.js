#!/usr/bin/env node
/**
 * Lay out "Air around us" as one golden afternoon on a headland above a blue bay, and write its place.
 *
 *   node tools/build/airaround.js     writes app/stages/purvai.json and app/lessons/evs-ukg-air-around-us.json
 *
 * Air cannot be seen and is never drawn. It is seen by what it moves: one number, how strongly the wind blows, goes over the meadow and moves everything. When
 * each word is spoken, in each of the four languages, stands in tools/build/purvai-times.json. The play is app/src/builders/purvai.js with its helpers; the land
 * is painted by tools/build/purvai-zameen.js, the cloth by purvai-kapde.js. (The page before this one was app/stages/hawaangan.json with
 * app/src/builders/hawakhel.js; those files are kept.)
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi and Odia come from raw/translations/. They are what the lesson has always said, so
 * the clips are the old ones. A clip is named after its step, so adding or moving a step means recording again from that step on. No step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-ukg-air-around-us', STAGE = 'purvai', LANGS = ['en', 'hi', 'mr', 'or'];
/** `kind`: what happens; `length`: seconds, never less than it was; `word`: the name in the sky. */
const STEPS = [
  { kind: 'hello', length: 11.5, word: { rows: ['AIR'], small: 'हवा' }, say: { en: 'Hello kids! Can you feel the breeze? Today we will learn about the air around us.', hi: 'नमस्ते बच्चो! क्या तुम्हें हवा महसूस हो रही है? आज हम अपने आसपास की हवा के बारे में सीखेंगे।' } },
  { kind: 'sock', length: 13, word: { rows: ['WIND'], small: 'बहती हवा' }, say: { en: 'We cannot see air, but we can feel it. Moving air is called wind. Look, the wind fills the wind sock!', hi: 'हवा हमें दिखती नहीं, पर हम उसे महसूस कर सकते हैं। बहती हुई हवा को पवन कहते हैं। देखो, हवा ने कपड़े की इस नली को भर दिया!' } },
  { kind: 'kite', length: 8.5, word: { rows: ['KITE'], small: 'पतंग' }, say: { en: 'The wind lifts the kite up, up, high in the sky!', hi: 'हवा पतंग को ऊपर, ऊपर, आसमान में ऊँचा उठाती है!' } },
  { kind: 'pinwheel', length: 8, word: { rows: ['PINWHEEL'], small: 'फिरकी' }, say: { en: 'The wind turns the pinwheel round and round.', hi: 'हवा फिरकी को गोल-गोल घुमाती है।' } },
  { kind: 'clothes', length: 9.5, word: { rows: ['CLOTHES'], small: 'कपड़े' }, say: { en: 'The wind flaps the wet clothes on the line, and helps them dry.', hi: 'हवा रस्सी पर टँगे गीले कपड़ों को लहराती है और उन्हें सुखाती है।' } },
  { kind: 'leaves', length: 8.5, word: { rows: ['LEAVES'], small: 'पत्ते' }, say: { en: 'Whoosh! The wind blows the leaves. See them fly and dance!', hi: 'सर्र! हवा पत्तों को उड़ाती है। देखो, वे उड़ते और नाचते हैं!' } },
  { kind: 'windmill', length: 10, word: { rows: ['WINDMILL'], small: 'पवनचक्की' }, say: { en: 'Far away, the strong wind turns the big windmills. They make electricity for us.', hi: 'दूर, तेज़ हवा बड़ी पवनचक्कियों को घुमाती है। वे हमारे लिए बिजली बनाती हैं।' } },
  { kind: 'sailboat', length: 9, word: { rows: ['SAILBOAT'], small: 'पाल वाली नाव' }, say: { en: 'The wind pushes the sail, and the boat moves on the water.', hi: 'हवा पाल को धकेलती है, और नाव पानी पर चलती है।' } },
  { kind: 'balloon', length: 10, word: { rows: ['BALLOON'], small: 'गुब्बारा' }, say: { en: 'We blow air into a balloon. Look, it gets bigger and bigger!', hi: 'हम गुब्बारे में हवा भरते हैं। देखो, यह बड़ा और बड़ा होता जा रहा है!' } },
  { kind: 'breathe', length: 10.5, word: { rows: ['BREATHE'], small: 'साँस' }, say: { en: 'We breathe air in, and breathe air out. We need air to live!', hi: 'हम साँस में हवा अंदर लेते हैं, और बाहर छोड़ते हैं। जीने के लिए हमें हवा चाहिए!' } },
  { kind: 'bye', length: 9, word: { rows: ['AIR'], small: 'हवा' }, say: { en: 'We cannot see air, but it is all around us. Air is everywhere!', hi: 'हवा दिखती नहीं, पर वह हमारे चारों ओर है। हवा हर जगह है!' } },
];
const TIMES = JSON.parse(await fs.readFile(new URL('./purvai-times.json', import.meta.url), 'utf8'));
/** The game: written, never spoken. `after`: a word of the step and how many seconds later its play is over, so that the question can come. Pictures: tools/build/purvai-cards.js. */
const PIC = Object.fromEntries(['kite', 'stone', 'house', 'clothes', 'chair', 'pot', 'boat', 'hill', 'brick', 'balloon', 'book'].map((k, i) => [k, i]));
const NAMES = {
  en: { kite: 'kite', stone: 'stone', house: 'house', clothes: 'clothes', chair: 'chair', pot: 'pot', boat: 'sailboat', hill: 'hill', brick: 'brick', balloon: 'balloon', book: 'book' },
  hi: { kite: 'पतंग', stone: 'पत्थर', house: 'घर', clothes: 'कपड़े', chair: 'कुर्सी', pot: 'मटका', boat: 'नाव', hill: 'पहाड़', brick: 'ईंट', balloon: 'गुब्बारा', book: 'किताब' },
  mr: { kite: 'पतंग', stone: 'दगड', house: 'घर', clothes: 'कपडे', chair: 'खुर्ची', pot: 'माठ', boat: 'नाव', hill: 'डोंगर', brick: 'वीट', balloon: 'फुगा', book: 'पुस्तक' },
  or: { kite: 'ଗୁଡ଼ି', stone: 'ପଥର', house: 'ଘର', clothes: 'ଲୁଗା', chair: 'ଚୌକି', pot: 'ମାଠିଆ', boat: 'ନୌକା', hill: 'ପାହାଡ଼', brick: 'ଇଟା', balloon: 'ବେଲୁନ୍', book: 'ବହି' },
};
const SAID = { en: { yes: 'Yes!', wrong: 'Look once more!' }, hi: { yes: 'हाँ!', wrong: 'फिर से देखो!' }, mr: { yes: 'हो!', wrong: 'पुन्हा बघ!' }, or: { yes: 'ହଁ!', wrong: 'ଆଉଥରେ ଦେଖ!' } };
const ASK = {
  kite: { cards: ['stone', 'kite', 'house'], right: 'kite', after: ['high', 2.8], en: 'What can the wind lift?', hi: 'हवा किसे उड़ा सकती है?', mr: 'वारा कशाला उडवू शकतो?', or: 'ପବନ କାହାକୁ ଉଡ଼ାଇପାରେ?' },
  clothes: { cards: ['chair', 'pot', 'clothes'], right: 'clothes', after: ['dry', 4.2], en: 'What flaps in the wind?', hi: 'हवा में क्या लहराता है?', mr: 'वाऱ्यात काय फडफडते?', or: 'ପବନରେ କ’ଣ ଫରଫର ଉଡ଼େ?' },
  sailboat: { cards: ['boat', 'hill', 'brick'], right: 'boat', after: ['moves', 4.6], en: 'What does the wind push?', hi: 'हवा किसे आगे बढ़ाती है?', mr: 'वारा कशाला पुढे ढकलतो?', or: 'ପବନ କାହାକୁ ଆଗକୁ ଠେଲେ?' },
  breathe: { cards: ['book', 'balloon', 'stone'], right: 'balloon', after: ['live', 3.6], en: 'What is full of air?', hi: 'किसमें हवा भरी है?', mr: 'कशात हवा भरली आहे?', or: 'କେଉଁଥିରେ ପବନ ଭରା ଅଛି?' },
};
const game = (kind, T) => { const a = ASK[kind]; if (!a) return {}; const yours = Object.fromEntries(LANGS.map((l) => [l, Math.round((T[a.after[0]][l] + a.after[1]) * 100) / 100])); return { yours, game: { cards: a.cards.map((c) => PIC[c]), right: a.cards.indexOf(a.right), ...Object.fromEntries(LANGS.map((l) => [l, { ask: a[l], ...SAID[l], names: Object.fromEntries(a.cards.map((c) => [PIC[c], NAMES[l][c]])) }])) } }; };
const plan = { steps: STEPS.map(({ kind, length, word }) => { const T = TIMES[kind], g = game(kind, T); /* a question, time to think, the right card by itself, and four seconds of joy: at least as long as it was */ return { kind, length: g.yours ? Math.max(length, Math.ceil((Math.max(...Object.values(g.yours)) + 1.35 + 5.2 + 4.5) * 10) / 10) : length, word, ...g, say: Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v[l]]))])) }; }) };

const stage = {
  id: STAGE,
  _comment: 'A headland above a blue bay: a meadow, a white cottage, a jetty, windmills on the far shore. Sky, land, water and everything in it are the play\'s own (app/src/builders/purvai.js and its helpers); the play also turns the colour, strength and direction of these lights from hour to hour and puts them back when it ends. WRITTEN BY tools/build/airaround.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in eyes and on round things: the sky that is seen is the play\'s.' },
  sun: { position: '-7 6 5', color: '#ffdcae', intensity: 2.2, _comment: 'Turned by the play from hour to hour.' },
  light: { sky: '#cfe0f0', ground: '#7e8a52', intensity: 0.7 },
  fog: { color: '#dfe4e2', near: 400, far: 3000 },
  shadows: true, shadow: { extent: 9, mapSize: 2048, centre: '-0.4 0.8 -4', contact: 0 },
  start: { position: '0 0.86 0', facing: 0 }, props: [],
};
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse).catch(() => null), { steps, add: step } = stepsFor(LESSON, await loadTables(), old), play = { id: 'purvaiPlay', build: 'purvai', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach((s, i) => step(s.say, Math.round(plan.steps[i].length * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('evs-ukg-air-around-us'), ...(old?.next ? { next: old.next } : {}),
  notes: 'Air around us, one golden afternoon on a headland above a blue bay. Air cannot be seen and is never drawn; it is seen by what it moves. One number, how strongly the wind blows, goes over the meadow from left to right, and grass, hair, shirts, cloth, leaves, sail and water all ask it, so a gust reaches one thing after the other. AIR: all is still; then the first breeze comes through the grass and two children of six hold out their hands. WIND: the sock hangs limp, fills from its mouth to its end and stands out straight. KITE: climbs with each "up" on a line in the boy\'s hands. PINWHEEL: in the girl\'s hand, slow, then so fast that its colours melt into rings. CLOTHES: hang wet and heavy and drip, flap, grow light and dry; a sleeve waves. LEAVES: whirl up round the goat kid. WINDMILL: far over the bay they turn, and a lamp is lit in the cottage window. SAILBOAT: the sail fills, the boat leans and goes. BALLOON: three breaths, bigger each time. BREATHE: chests rise and fall, a feather shows it. After four lines one question with three cards; the wind tries all three and carries off the light one, and a small pinwheel stands in the meadow for each. The place is app/stages/purvai.json, the play app/src/builders/purvai.js; when each word is spoken stands in tools/build/purvai-times.json. Words, layout and times come from tools/build/airaround.js: change them there.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
