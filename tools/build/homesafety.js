#!/usr/bin/env node
/**
 * "Safe at home" (evs-lkg-home-safety): one warm flat like a doll's house without its front, and in it a boy of five in a towel cape, his kitten, Mummy and
 * Papa. In every room is one thing that is hot, sharp, live, high or wet; he stops, takes the kitten into his arms, and shows the safe way.
 *
 *   node tools/build/homesafety.js     writes app/stages/hifazat.json and app/lessons/evs-lkg-home-safety.json
 *
 * Everything that is seen is built and played by `hifazat` (app/src/builders/hifazat.js and its helpers hifazat-*.js). Here is written what it plays: the acts,
 * the big words, the questions with their cards in four languages (GAME), and the second of every word (homesafe-times.json, measured on the recordings). People, cloth, kitten and pictures are made by
 * tools/build/hifazat-make.js, hifazat-cards.js, hifazat-billi.js, hifazat-pictures.js and hifazat-sky.js.
 *
 * What is said, and its recordings, are the lesson's own and are not changed here: they are read out of the lesson file as it stands and written back. No step
 * is shorter than it was. THE SAFE WAY IS WHAT IS SHOWN: nobody, not even the kitten, ever touches a hot, sharp or live thing, and nobody is hurt or afraid.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-lkg-home-safety', STAGE = 'hifazat', TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools/build/homesafe-times.json'), 'utf8')).steps;
/** The shortest each step may be, in seconds: as it was before this version. */
const LEAST = [8, 9.5, 9, 9.5, 9.5, 10, 9.5, 10, 8];
/** `en`: what the voice says, only to be sure that this and the lesson are the same; `word`: the big word in its rows, `ink`: red for what is dangerous, green for what is safe, blue for a place; `at`: with which word it comes. */
const STEPS = [
  { en: 'Hello kids! Let us learn how to stay safe at home.', word: ['SAFE'], hindi: 'सुरक्षित', ink: 'g', at: 'name' },
  { en: 'Mummy is ironing. The iron is very hot! Never touch a hot iron.', word: ['HOT'], hindi: 'गरम', ink: 'r', at: 'hot' },
  { en: 'This is a plug socket. Never put your fingers in a plug socket!', word: ['PLUG', 'SOCKET'], hindi: 'बिजली का सॉकेट', ink: 'r', at: 'name' },
  { en: 'A knife is very sharp. Knives are only for grown-ups.', word: ['KNIFE'], hindi: 'चाकू', ink: 'r', at: 'name' },
  { en: 'Scissors are sharp too. Never play with scissors.', word: ['SCISSORS'], hindi: 'कैंची', ink: 'r', at: 'name' },
  { en: 'Medicine is not a sweet. Take medicine only from Mummy or Papa.', word: ['MEDICINE'], hindi: 'दवाई', ink: 'r', at: 'name' },
  { en: 'Never climb on the balcony wall. You can fall down!', word: ['BALCONY'], hindi: 'बालकनी', ink: 'b', at: 'name' },
  { en: 'The floor is wet. Walk slowly, do not run!', word: ['WET FLOOR'], hindi: 'गीला फ़र्श', ink: 'b', at: 'name' },
  { en: 'Be careful, and stay safe at home!', word: ['SAFE'], hindi: 'सुरक्षित', ink: 'g', at: 'two' },
];
/** The pictures of the cards, in the order of the sheet that hifazat-cards.js makes. */
const CARDS = ['iron', 'pillow', 'ball', 'papa', 'child', 'cat', 'mummy', 'floor', 'wall', 'chair', 'slowly', 'running', 'jumping'], LANGS = ['en', 'hi', 'mr', 'or'];
/** The questions, by the number of the step: `cards` from the left, `right`: which of them it is; `from`: after which second it is asked, out of the seconds of the words (when the act is over). Every sentence is written on the screen, never spoken. */
const GAME = {
  names: {
    iron: { en: 'iron', hi: 'इस्त्री', mr: 'इस्त्री', or: 'ଇସ୍ତ୍ରୀ' }, pillow: { en: 'pillow', hi: 'तकिया', mr: 'उशी', or: 'ତକିଆ' }, ball: { en: 'ball', hi: 'गेंद', mr: 'चेंडू', or: 'ବଲ୍' }, papa: { en: 'Papa', hi: 'पापा', mr: 'बाबा', or: 'ବାପା' }, child: { en: 'a child', hi: 'बच्चा', mr: 'मूल', or: 'ପିଲା' }, cat: { en: 'kitten', hi: 'बिल्ली', mr: 'मांजर', or: 'ବିଲେଇ' }, mummy: { en: 'Mummy', hi: 'मम्मी', mr: 'आई', or: 'ମା' },
    floor: { en: 'on the floor', hi: 'फ़र्श पर', mr: 'जमिनीवर', or: 'ଚଟାଣରେ' }, wall: { en: 'on the wall', hi: 'दीवार पर', mr: 'भिंतीवर', or: 'କାନ୍ଥ ଉପରେ' }, chair: { en: 'on a chair', hi: 'कुर्सी पर', mr: 'खुर्चीवर', or: 'ଚୌକି ଉପରେ' }, slowly: { en: 'slowly', hi: 'धीरे-धीरे', mr: 'हळू हळू', or: 'ଧୀରେ ଧୀରେ' }, running: { en: 'running', hi: 'दौड़कर', mr: 'धावत', or: 'ଦୌଡ଼ି' }, jumping: { en: 'jumping', hi: 'कूदकर', mr: 'उड्या मारत', or: 'ଡେଇଁ' },
  },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  2: { from: (w) => Math.max(w.three + 0.7, w.hot + 2.25) + 3.2, cards: ['ball', 'iron', 'pillow'], right: 1, ask: { en: 'What is hot?', hi: 'गरम क्या है?', mr: 'गरम काय आहे?', or: 'ଗରମ କ’ଣ?' }, yes: { en: 'Yes! The iron!', hi: 'हाँ! इस्त्री!', mr: 'हो! इस्त्री!', or: 'ହଁ! ଇସ୍ତ୍ରୀ!' } },
  4: { from: (w) => w.two + 7.2, cards: ['papa', 'child', 'cat'], right: 0, ask: { en: 'Who may use a knife?', hi: 'चाकू कौन चलाए?', mr: 'चाकू कोण वापरेल?', or: 'ଛୁରୀ କିଏ ଧରିବେ?' }, yes: { en: 'Yes! Papa!', hi: 'हाँ! पापा!', mr: 'हो! बाबा!', or: 'ହଁ! ବାପା!' } },
  6: { from: (w) => w.two + 7.6, cards: ['cat', 'child', 'mummy'], right: 2, ask: { en: 'Who gives medicine?', hi: 'दवाई कौन दे?', mr: 'औषध कोण देईल?', or: 'ଔଷଧ କିଏ ଦେବେ?' }, yes: { en: 'Yes! Mummy or Papa!', hi: 'हाँ! मम्मी या पापा!', mr: 'हो! आई किंवा बाबा!', or: 'ହଁ! ମା କିମ୍ବା ବାପା!' } },
  7: { from: (w) => w.two + 4.2, cards: ['chair', 'floor', 'wall'], right: 1, ask: { en: 'Where do we stand?', hi: 'हम कहाँ खड़े हों?', mr: 'आपण कुठे उभे राहू?', or: 'ଆମେ କେଉଁଠି ଠିଆ ହେବା?' }, yes: { en: 'Yes! On the floor!', hi: 'हाँ! फ़र्श पर!', mr: 'हो! जमिनीवर!', or: 'ହଁ! ଚଟାଣରେ!' } },
  8: { from: (w) => Math.max(w.three + 4.2, w.two + 5.6), cards: ['running', 'jumping', 'slowly'], right: 2, ask: { en: 'How do we walk?', hi: 'हम कैसे चलें?', mr: 'आपण कसे चालू?', or: 'ଆମେ କିପରି ଚାଲିବା?' }, yes: { en: 'Yes! Slowly!', hi: 'हाँ! धीरे-धीरे!', mr: 'हो! हळू हळू!', or: 'ହଁ! ଧୀରେ ଧୀରେ!' } },
};
/** From the question to the end of the step: the cards come (1.35), four seconds to choose, and the right one lights by itself 4.5 before the end (jadukhel.js). */
const PLAY = 9.85;
const yoursOf = (i) => Object.fromEntries(LANGS.map((l) => [l, Math.round(GAME[i + 1].from(Object.fromEntries(Object.entries(TIMES[i].words).map(([n, v]) => [n, v[l] ?? v.en]))) * 100) / 100])), gameOf = (n) => { const g = GAME[n]; return { cards: g.cards.map((c) => CARDS.indexOf(c)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: g.cards.map((c) => GAME.names[c][l]) }])) }; };
STEPS.forEach((s, i) => { if (!GAME[i + 1]) return; s.yours = yoursOf(i); s.game = gameOf(i + 1); TIMES[i].long = Math.max(TIMES[i].long, Math.ceil((Math.max(...Object.values(s.yours)) + PLAY) * 2) / 2); });
const plan = { steps: STEPS.map(({ word, hindi, ink, at, under, yours, game }, i) => ({ act: TIMES[i].act, length: TIMES[i].long, words: TIMES[i].words, word, hindi, ink, at, under, yours, game })) };

const stage = {
  id: STAGE,
  _comment: 'The flat of "Safe at home": six rooms in a row, open to the child. All that is seen is the lesson\'s own (app/src/builders/hifazat.js and its helpers). WRITTEN BY tools/build/homesafety.js: change the place there, not here.',
  sky: { hdri: 'hifazat.jpg', intensity: 0.62, _comment: 'The light of a room all round, for soft light and for the shine in steel, tiles and eyes; painted by tools/build/hifazat-sky.js.' },
  sun: { position: '-3.6 3.6 4.4', color: '#ffe3b8', intensity: 0.92, _comment: 'The morning, from the left behind the child: every face is in the light.' },
  light: { sky: '#fbf0e0', ground: '#d2ae8a', intensity: 0.50 },
  shadows: true,
  shadow: { extent: 2.7, mapSize: 1536, centre: '0 0.9 -1.5', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [],
};
const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); if (old.steps.length !== STEPS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${STEPS.length} here`);
const steps = old.steps.map((was, i) => { if (was.script.en !== STEPS[i].en) throw new Error(`${LESSON} step ${i + 1}: the lesson says "${was.script.en}", and this says "${STEPS[i].en}"`); if (TIMES[i].long < LEAST[i]) throw new Error(`${LESSON} step ${i + 1} would be shorter than it was`); return { duration: Math.round(TIMES[i].long * 1000), script: was.script, audio: was.audio, show: ['flat'] }; });
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('evs-lkg-home-safety'),
  notes: 'Safe at home (sheet: Nursery "Safe and unsafe things at home", LKG "Safety at home"): a boy of five in a towel cape, his kitten, Mummy and Papa, in their own flat, one room a step. 1, he waves, the badge with the star comes, seven stars wait on the wall. 2 HOT, Mummy irons, the kitten is curious, he takes it into his arms and steps away. 3 PLUG SOCKET, Mummy shuts its lid and the small light in it goes calm. 4 KNIFE, only Papa cuts; it goes back into its block high up; the boy washes tomatoes. 5 SCISSORS lie closed; he gives them to Mummy handle first, she cuts a star, he sticks it on. 6 MEDICINE and sweets look alike: Papa takes the bottle, gives one spoon, shuts the cupboard. 7 BALCONY, both feet on the floor, his hand in Mummy\'s, he looks at a kite in the free air above the rail. 8 WET FLOOR, slow steps with open arms beside a pool that mirrors door, lamp and boy; the kitten slides softly on its bottom; Papa mops. 9 SAFE, seven stars, all on the sofa. After 2, 4, 6, 7 and 8 one question with three picture cards (GAME). ' +
    'The safe way is what is shown: nobody ever touches a hot, sharp or live thing. The words said are kept from the lesson as it stands; the layout comes from tools/build/homesafety.js: change it there.',
  objects: [{ id: 'flat', build: 'hifazat', contact: false, position: '0 0 0', params: { plan: JSON.stringify(plan) } }], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
