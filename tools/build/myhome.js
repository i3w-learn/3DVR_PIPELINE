#!/usr/bin/env node
/**
 * "My home": the house that opens.
 *
 *   node tools/build/myhome.js     rewrites app/stages/gharaunda.json and app/lessons/evs-lkg-my-home.json
 *
 *   1 HOME          morning: Meena waves before her house; its door opens, then its whole front, and in every room a light goes on
 *   2 KITCHEN       mother rolls a roti at the gas stove; the flame is blue, the pot steams, the roti puffs up
 *   3 BEDROOM       evening: her big sister in bed under a quilt, a lamp, stars in the window; she yawns
 *   4 BATHROOM      her brother, in vest and shorts, foam in his hair, pours the mug over it and rubs his hair dry with a big towel
 *   5 SITTING ROOM  the baby on the sofa beside his sister claps and plays peekaboo with a cushion
 *   6 MY FAMILY     all eight before the house at dusk; pillow, pot and towel go back to their rooms
 *
 * The voice says what is done in each room and not the room's name: there is no voice for a new sentence, so every line is one that was recorded for another
 * lesson (LINES), word for word in all four languages, and is read out of that lesson's file here. tools/build/carry-clips.js copies the recordings. What is said
 * is not changed by this tool, and no step is shorter than it was: both are checked below. When a word is said stands in tools/build/myhome-times.json.
 *
 * After steps 2 to 6 one small thing is asked (GAME); it is written, never spoken. A right answer lights a window of the house for the last picture.
 *
 * House, garden, rooms and people: app/src/builders/gharaunda.js and its helpers.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-lkg-my-home', STAGE = 'gharaunda', LANGS = ['en', 'hi', 'mr', 'or'];
/** Whose recorded sentence each step says: [lesson, number of the step there]. */
const LINES = [['eng-lkg-myself', 5], ['gk-lkg-kitchen-things', 2], ['eng-nur-feelings', 7], ['evs-nur-good-habits', 4], ['evs-nur-my-family', 8], ['evs-nur-my-family', 9]];
/** No step is ever shorter than this (seconds). */
const LEAST = [10, 9, 9.5, 9, 10, 10];
/** A question takes this long: the cards rise, a child looks and chooses, the right one lights by itself, a window lights up. */
/* `rest`: so much longer; `tail`: so much of the step comes after the question is over */
const PLAY = 1.35 + 5.4 + 3.4;
const TIMES = JSON.parse(await fs.readFile(new URL('./myhome-times.json', import.meta.url), 'utf8'));

const STEPS = [
  { word: 'HOME', hindi: 'घर', long: 12.5 },
  { word: 'KITCHEN', hindi: 'रसोई', long: 10 },
  { word: 'BEDROOM', hindi: 'सोने का कमरा', long: 10 },
  { word: 'BATHROOM', hindi: 'स्नानघर', long: 10 },
  { word: 'SITTING ROOM', hindi: 'बैठक', long: 10 },
  { word: 'MY FAMILY', hindi: 'मेरा परिवार', long: 11 },
];
/** What is on the cards, by its place on the sheet of pictures (app/assets/textures/gharaunda_cards.webp). */
const CARDS = ['kitchen', 'bedroom', 'bathroom', 'sofa', 'pot', 'roof'];
const GAME = {
  names: { en: ['Kitchen', 'Bedroom', 'Bathroom', 'Sofa', 'Pot', 'Roof'], hi: ['रसोई', 'सोने का कमरा', 'स्नानघर', 'सोफ़ा', 'पतीला', 'छत'], mr: ['स्वयंपाकघर', 'झोपायची खोली', 'न्हाणीघर', 'सोफा', 'पातेले', 'छप्पर'], or: ['ରୋଷେଇ ଘର', 'ଶୋଇବା ଘର', 'ଗାଧୁଆ ଘର', 'ସୋଫା', 'ହାଣ୍ଡି', 'ଛାତ'] },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  2: { from: 9.0, cards: ['kitchen', 'bedroom', 'bathroom'], right: 0, ask: { en: 'Where do we cook?', hi: 'हम खाना कहाँ बनाते हैं?', mr: 'आपण स्वयंपाक कुठे करतो?', or: 'ଆମେ କେଉଁଠି ରାନ୍ଧୁ?' }, yes: { en: 'Yes! The kitchen!', hi: 'हाँ! रसोई!', mr: 'हो! स्वयंपाकघर!', or: 'ହଁ! ରୋଷେଇ ଘର!' } },
  3: { from: 8.6, rest: 1.6, cards: ['bathroom', 'kitchen', 'bedroom'], right: 2, ask: { en: 'Where do we sleep?', hi: 'हम कहाँ सोते हैं?', mr: 'आपण कुठे झोपतो?', or: 'ଆମେ କେଉଁଠି ଶୋଉ?' }, yes: { en: 'Yes! The bedroom!', hi: 'हाँ! सोने का कमरा!', mr: 'हो! झोपायची खोली!', or: 'ହଁ! ଶୋଇବା ଘର!' } },
  4: { from: 8.8, cards: ['bedroom', 'bathroom', 'kitchen'], right: 1, ask: { en: 'Where do we take a bath?', hi: 'हम कहाँ नहाते हैं?', mr: 'आपण कुठे आंघोळ करतो?', or: 'ଆମେ କେଉଁଠି ଗାଧାଉ?' }, yes: { en: 'Yes! The bathroom!', hi: 'हाँ! स्नानघर!', mr: 'हो! न्हाणीघर!', or: 'ହଁ! ଗାଧୁଆ ଘର!' } },
  5: { from: 8.2, cards: ['roof', 'sofa', 'pot'], right: 1, ask: { en: 'Where is the baby?', hi: 'मुन्ना कहाँ है?', mr: 'बाळ कुठे आहे?', or: 'ଛୁଆ କେଉଁଠି?' }, yes: { en: 'Yes! On the sofa!', hi: 'हाँ! सोफ़े पर!', mr: 'हो! सोफ्यावर!', or: 'ହଁ! ସୋଫା ଉପରେ!' } },
  6: { from: 7.6, rest: 5.0, tail: 2.6, cards: ['kitchen', 'bedroom', 'bathroom'], right: 1, ask: { en: 'Where does the pillow go?', hi: 'तकिया कहाँ रखें?', mr: 'उशी कुठे ठेवू?', or: 'ତକିଆ କେଉଁଠି ରଖିବା?' }, yes: { en: 'Yes! The bedroom!', hi: 'हाँ! सोने का कमरा!', mr: 'हो! झोपायची खोली!', or: 'ହଁ! ଶୋଇବା ଘର!' } },
};
const gameOf = (n) => { const g = GAME[n]; return g ? { cards: g.cards.map((w) => CARDS.indexOf(w)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: GAME.names[l] }])) } : undefined; }, lengthOf = (i) => Math.max(LEAST[i], GAME[i + 1] ? Math.ceil((GAME[i + 1].from + PLAY + (GAME[i + 1].rest ?? 0)) * 10) / 10 : STEPS[i].long);
const plan = { steps: STEPS.map(({ word, hindi }, i) => ({ word, hindi, length: lengthOf(i), at: TIMES[`s0${i + 1}`], ...(GAME[i + 1] ? { yours: Object.fromEntries(LANGS.map((l) => [l, GAME[i + 1].from])), game: gameOf(i + 1), ...(GAME[i + 1].tail ? { tail: GAME[i + 1].tail } : {}) } : {}) })) };

const stage = {
  id: STAGE,
  _comment: 'A small Indian house with its garden in a village, whose front opens so that all four rooms are seen, for the lesson about the home. All that is seen is the lesson\'s own (app/src/builders/gharaunda.js and its helpers), which also turns the light from hour to hour and puts it back when it ends. WRITTEN BY tools/build/myhome.js: change the place there, not here.',
  sky: { hdri: 'kutumb.jpg', intensity: 0.4, _comment: 'Only for the shine in steel, brass and eyes: the sky that is seen is the play\'s.' },
  sun: { position: '-7 7 7', color: '#ffe2b4', intensity: 3, _comment: 'Turned by the play from step to step.' },
  light: { sky: '#bcd3f2', ground: '#b39a74', intensity: 0.9 },
  shadows: true,
  shadow: { extent: 5.2, mapSize: 2048, centre: '0 2 -6', contact: 0 },
  start: { position: '0 1.15 0', facing: 0 },
  props: [],
};

const readJson = async (file) => JSON.parse(await fs.readFile(file, 'utf8'));
const old = await readJson(lessonFile(LESSON)).catch(() => null), play = { id: 'homePlay', build: 'gharaunda', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }, steps = [];
for (const [i, [lesson, n]] of LINES.entries()) {
  const { script } = (await readJson(lessonFile(lesson))).steps[n - 1], audio = `${LESSON}-s0${i + 1}.mp3`; for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, audio));
  steps.push({ duration: Math.round(plan.steps[i].length * 1000), script, audio, show: [play.id] });
}
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('evs-lkg-my-home'),
  notes:
    'The rooms of a home (sheet topic 101, "My home"), as a house that opens (app/stages/gharaunda.json, app/src/builders/gharaunda.js). Step 1: Meena waves in the morning before her small blue house with its tiled roof; the carved door opens, then the whole front swings aside in two halves, and in each of the four rooms a light goes on. ' +
    'Step 2, the kitchen: mother rolls a roti by the gas stove with its blue flame; a pot steams, the roti puffs up. Step 3, the bedroom in the evening: her big sister in bed, a lamp, stars in the window; she yawns. Step 4, the bathroom: her brother, in a vest and shorts, washes the foam out of his hair with a mug and rubs it dry with a big towel. Step 5, the sitting room: the baby on the sofa beside his sister claps and plays peekaboo with a cushion. Step 6: all eight before the house at dusk; the windows light up, and a pillow, a pot and a towel fly back to their rooms. ' +
    'There is no voice for a new sentence, so each line is one recorded for another lesson: the voice says what is done in the room, and the name of the room is written, not spoken. After steps 2 to 6 a small question is written (never spoken) with three cards; the right one answers by itself if nobody chooses. ' +
    'Words, layout and times come from tools/build/myhome.js and tools/build/myhome-times.json: change them there.',
  objects: [play],
  steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
