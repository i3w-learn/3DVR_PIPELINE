#!/usr/bin/env node
/**
 * "Places around us": a walk through one little old town, and a letter for mother.
 *
 *   node tools/build/places.js     rewrites app/stages/nukkad.json and app/lessons/gk-lkg-places-around-us.json
 *
 *   1 the street      morning: Chinni comes along with her grandfather, waves, and shows the street and her letter
 *   2 hospital        white, a green plus; the doctor puts a bandage on a boy's arm and he laughs; the ambulance comes at its word
 *   3 police station  khaki and blue; the officer holds back a van with his hand and lets them cross
 *   4 post office     red brick; on the tips of her toes she lets the letter fall into the round red box
 *   5 bank  6 school  7 temple  8 park  9 railway station: the train rolls in at its word, mother steps out   10 evening: all the lamps
 *
 * What is said is not changed by this tool and no step is shorter than it was: both are checked below. When a word is said stands in tools/build/places-times.json.
 * After steps 3, 4, 5, 6 and 9 one small thing is asked (GAME); it is written, never spoken.
 * Street, places and people: app/src/builders/nukkad.js and its helpers.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'gk-lkg-places-around-us', STAGE = 'nukkad', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./places-times.json', import.meta.url), 'utf8'));
/** No step is ever shorter than this (thousandths of a second). */
const LEAST = [9000, 17299, 16718, 16718, 16718, 16718, 16718, 15725, 19171, 12500];
const STEPS = [
  { word: 'PLACES', hindi: 'हमारे आसपास की जगहें' }, { word: 'HOSPITAL', hindi: 'अस्पताल' }, { word: 'POLICE STATION', hindi: 'पुलिस थाना' }, { word: 'POST OFFICE', hindi: 'डाकघर' }, { word: 'BANK', hindi: 'बैंक' },
  { word: 'SCHOOL', hindi: 'स्कूल' }, { word: 'TEMPLE', hindi: 'मंदिर' }, { word: 'PARK', hindi: 'पार्क' }, { word: 'RAILWAY STATION', hindi: 'रेलवे स्टेशन' }, { word: 'PLACES', hindi: 'हमारे आसपास की जगहें' },
];
/** What is on the cards, by its place on the sheet of pictures (app/assets/textures/nukkad_cards.webp). */
const CARDS = ['hospital', 'police', 'post', 'bank', 'school', 'temple', 'park', 'station'];
const NAMES = {
  en: ['Hospital', 'Police', 'Post office', 'Bank', 'School', 'Temple', 'Park', 'Station'], hi: ['अस्पताल', 'पुलिस', 'डाकघर', 'बैंक', 'स्कूल', 'मंदिर', 'पार्क', 'स्टेशन'],
  mr: ['रुग्णालय', 'पोलीस', 'पोस्ट', 'बँक', 'शाळा', 'मंदिर', 'उद्यान', 'स्टेशन'], or: ['ଡାକ୍ତରଖାନା', 'ଥାନା', 'ଡାକଘର', 'ବ୍ୟାଙ୍କ', 'ସ୍କୁଲ', 'ମନ୍ଦିର', 'ପାର୍କ', 'ଷ୍ଟେସନ'],
};
const GAME = {
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  3: { from: 7.6, cards: ['hospital', 'bank', 'park'], right: 0, ask: { en: 'Where do doctors help us?', hi: 'डॉक्टर हमें कहाँ ठीक करते हैं?', mr: 'डॉक्टर आपल्याला कुठे बरं करतात?', or: 'ଡାକ୍ତର ଆମକୁ କେଉଁଠି ଭଲ କରନ୍ତି?' }, yes: { en: 'Yes! The hospital!', hi: 'हाँ! अस्पताल!', mr: 'हो! रुग्णालय!', or: 'ହଁ! ଡାକ୍ତରଖାନା!' } },
  4: { from: 7.4, cards: ['school', 'post', 'temple'], right: 1, ask: { en: 'Where do we post a letter?', hi: 'हम चिट्ठी कहाँ डालते हैं?', mr: 'आपण पत्र कुठे टाकतो?', or: 'ଆମେ ଚିଠି କେଉଁଠି ପକାଉ?' }, yes: { en: 'Yes! The post office!', hi: 'हाँ! डाकघर!', mr: 'हो! पोस्ट ऑफिस!', or: 'ହଁ! ଡାକଘର!' } },
  5: { from: 8.7, cards: ['park', 'station', 'bank'], right: 2, ask: { en: 'Where is our money safe?', hi: 'हमारे पैसे कहाँ सुरक्षित हैं?', mr: 'आपले पैसे कुठे सुरक्षित असतात?', or: 'ଆମ ଟଙ୍କା କେଉଁଠି ସୁରକ୍ଷିତ?' }, yes: { en: 'Yes! The bank!', hi: 'हाँ! बैंक!', mr: 'हो! बँक!', or: 'ହଁ! ବ୍ୟାଙ୍କ!' } },
  6: { from: 7.4, cards: ['school', 'bank', 'hospital'], right: 0, ask: { en: 'Where do we learn?', hi: 'हम कहाँ पढ़ते हैं?', mr: 'आपण कुठे शिकतो?', or: 'ଆମେ କେଉଁଠି ପଢ଼ୁ?' }, yes: { en: 'Yes! The school!', hi: 'हाँ! स्कूल!', mr: 'हो! शाळा!', or: 'ହଁ! ସ୍କୁଲ!' } },
  9: { from: 11.4, cards: ['temple', 'station', 'post'], right: 1, ask: { en: 'Where do we get on a train?', hi: 'हम रेलगाड़ी में कहाँ बैठते हैं?', mr: 'आपण रेल्वेत कुठे बसतो?', or: 'ଆମେ ଟ୍ରେନରେ କେଉଁଠି ଚଢ଼ୁ?' }, yes: { en: 'Yes! The station!', hi: 'हाँ! स्टेशन!', mr: 'हो! स्टेशन!', or: 'ହଁ! ଷ୍ଟେସନ!' } },
};
const gameOf = (n) => { const g = GAME[n]; return { cards: g.cards.map((w) => CARDS.indexOf(w)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: NAMES[l] }])) }; };
const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));
const plan = { steps: STEPS.map(({ word, hindi }, i) => ({ word, hindi, length: LEAST[i] / 1000, at: TIMES[`s${String(i + 1).padStart(2, '0')}`], ...(GAME[i + 1] ? { yours: Object.fromEntries(LANGS.map((l) => [l, GAME[i + 1].from])), game: gameOf(i + 1) } : {}) })) };

const stage = {
  id: STAGE,
  _comment: 'One street of a small old Indian town with its hospital, police station, post office, bank, school, temple, park and railway station, for the lesson about the places around us. All that is seen is the lesson\'s own (app/src/builders/nukkad.js and its helpers), which also turns the light from morning to evening and puts it back when it ends. WRITTEN BY tools/build/places.js: change the place there, not here.',
  sky: { hdri: 'kutumb.jpg', intensity: 0.4, _comment: 'Only for the shine in steel, brass and eyes: the sky that is seen is the play\'s.' },
  sun: { position: '-7 7 7', color: '#ffe2b4', intensity: 3, _comment: 'Turned by the play from step to step.' },
  light: { sky: '#bcd3f2', ground: '#b39a74', intensity: 0.9 },
  shadows: true, shadow: { extent: 9, mapSize: 2048, centre: '0 1 -5', contact: 0 }, start: { position: '0 1.15 0', facing: 0 }, props: [],
};
const play = { id: 'placesPlay', build: 'nukkad', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }, steps = [];
for (const [i, s] of old.steps.entries()) { for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, s.audio)); if (s.audio !== `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`) throw new Error(`step ${i + 1} would change what is said`); if (LEAST[i] < s.duration) throw new Error(`step ${i + 1} would be shorter than it was`); steps.push({ ...s, duration: LEAST[i], show: [play.id] }); }
const lesson = {
  ...old, stage: STAGE, music: musicOf('gk-lkg-places-around-us'),
  notes:
    'A walk through one little old town (app/stages/nukkad.json, app/src/builders/nukkad.js): a girl, her grandfather and a letter for mother. Step 1: morning in the street, she waves and shows her letter. Step 2, the hospital: white, with a green plus; the doctor puts a bandage on a boy\'s arm and he laughs; the ambulance comes at its word. Step 3, the police station: the officer holds back a van and lets them cross. ' +
    'Step 4, the post office: the letter falls into the round red box. Step 5, the bank: at a counter the coins come out of her clay pig one by one, each turns once and flies into the safe; its iron door shuts, the wheel turns. Step 6, the school: the bell swings, children run out, one reads, two play ball. Step 7, the temple, seen from outside, no figure of a god: shoes off, she rings the bell, folds her hands, lays down a marigold. Step 8, the park: she swings, two others slide. ' +
    'Step 9, the railway station, pink sky: the train rolls in at its word, mother steps out, they run into each other\'s arms. Step 10: evening, her map is full, every painted house hops as it is named. ' +
    'After steps 3, 4, 5, 6 and 9 a small question is written (never spoken) with three cards and a small map that gets one more house; the right one answers by itself if nobody chooses. Words, layout and times come from tools/build/places.js and tools/build/places-times.json: change them there.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
