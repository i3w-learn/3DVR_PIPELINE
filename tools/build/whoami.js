#!/usr/bin/env node
/**
 * Lay "Who am I? Our helpers" out: a round town square with six doors, and behind each a helper to be guessed.
 *
 *   node tools/build/whoami.js     writes app/stages/chowk.json and app/lessons/gk-lkg-who-am-i.json
 *
 * Didi and her small brother Munna go from door to door with a basket of flowers. Each helper has two steps: the RIDDLE (nothing is spoken: the teacher reads it
 * under the picture; a shadow moves behind the frosted pane, three things come out from under their covers one after another, three faces ask "Who am I?") and
 * the ANSWER (the door opens at the word; the helper comes out and works). At the end the children give everybody a flower.
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was: both are checked below. When a word is said, in
 * each language, stands in tools/build/whoami-times.json; every act goes by that.
 *
 * What is seen: app/src/builders/chowk.js and its helpers. Shapes and pictures: tools/build/chowk-make.js, chowk-pictures.js, chowk-cards.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'gk-lkg-who-am-i', STAGE = 'chowk', LANGS = ['en', 'hi', 'mr', 'or'];
/** No step is ever shorter than this (seconds). */
const LEAST = [10.5, 7.5, 9, 7.5, 8, 7.5, 8, 7.5, 8, 7.5, 8, 7.5, 8, 7.5];
const TIMES = JSON.parse(await fs.readFile(new URL('./whoami-times.json', import.meta.url), 'utf8'));

/** The steps. An answer: the word that stands there (`/` begins a second line), its Hindi, how long it is. A riddle: the names of its three things. And what is said (English and Hindi; the other languages keep what they have). */
const STEPS = [
  { word: 'OUR/HELPERS', hindi: 'हमारे मददगार', long: 10.5, say: { en: 'Hello kids! These are our community helpers. Every one of them helps us.', hi: 'नमस्ते बच्चो! ये हमारे मददगार हैं। ये सब हमारी मदद करते हैं।' } },
  { things: [{ en: 'Stethoscope', hi: 'स्टेथोस्कोप', mr: 'स्टेथोस्कोप', or: 'ଷ୍ଟେଥୋସ୍କୋପ' }, { en: 'Thermometer', hi: 'थर्मामीटर', mr: 'थर्मामीटर', or: 'ଥର୍ମୋମିଟର' }, { en: 'Medicine bag', hi: 'दवाइयों का बैग', mr: 'औषधांची बॅग', or: 'ଔଷଧ ବ୍ୟାଗ' }], say: { en: 'I have a stethoscope, a thermometer and a medicine bag. Who am I?', hi: 'मेरे पास स्टेथोस्कोप, थर्मामीटर और दवाइयों का बैग है। मैं कौन हूँ?' } },
  { word: 'DOCTOR', hindi: 'डॉक्टर', long: 10.2, say: { en: 'This is a doctor. When we are ill, the doctor makes us well.', hi: 'यह डॉक्टर हैं। जब हम बीमार होते हैं, डॉक्टर हमें ठीक करते हैं।' } },
  { things: [{ en: 'Blackboard', hi: 'ब्लैकबोर्ड', mr: 'फळा', or: 'କଳାପଟା' }, { en: 'Books', hi: 'किताबें', mr: 'पुस्तकं', or: 'ବହି' }, { en: 'Bell', hi: 'घंटी', mr: 'घंटा', or: 'ଘଣ୍ଟି' }], say: { en: 'I have a blackboard, books and a bell. Who am I?', hi: 'मेरे पास ब्लैकबोर्ड, किताबें और घंटी है। मैं कौन हूँ?' } },
  { word: 'TEACHER', hindi: 'शिक्षिका', long: 9.6, say: { en: 'This is a teacher. She teaches us.', hi: 'यह शिक्षिका हैं। वे हमें पढ़ाती हैं।' } },
  { things: [{ en: 'Cap', hi: 'टोपी', mr: 'टोपी', or: 'ଟୋପି' }, { en: 'Whistle', hi: 'सीटी', mr: 'शिट्टी', or: 'ସିଟି' }, { en: 'Stop sign', hi: 'रुकने का संकेत', mr: 'थांबा पाटी', or: 'ଅଟକିବା ସଙ୍କେତ' }], say: { en: 'I have a cap, a whistle and a stop sign. Who am I?', hi: 'मेरे पास टोपी, सीटी और रुकने का संकेत है। मैं कौन हूँ?' } },
  { word: 'POLICE/OFFICER', hindi: 'पुलिस', long: 10.5, say: { en: 'This is a police officer. The police keep us safe.', hi: 'यह पुलिस हैं। पुलिस हमारी रक्षा करती है।' } },
  { things: [{ en: 'Spade', hi: 'फावड़ा', mr: 'फावडं', or: 'କୋଦାଳ' }, { en: 'Watering can', hi: 'पानी का झारा', mr: 'झारी', or: 'ପାଣି ଝରା' }, { en: 'Vegetables', hi: 'सब्ज़ियाँ', mr: 'भाज्या', or: 'ପନିପରିବା' }], say: { en: 'I have a spade, a watering can and a basket of vegetables. Who am I?', hi: 'मेरे पास फावड़ा, पानी का झारा और सब्ज़ियों की टोकरी है। मैं कौन हूँ?' } },
  { word: 'FARMER', hindi: 'किसान', long: 9.6, say: { en: 'This is a farmer. The farmer grows our food.', hi: 'यह किसान हैं। किसान हमारे लिए अनाज उगाते हैं।' } },
  { things: [{ en: 'Red helmet', hi: 'लाल हेलमेट', mr: 'लाल हेल्मेट', or: 'ନାଲି ହେଲମେଟ' }, { en: 'Hose', hi: 'पानी का पाइप', mr: 'पाण्याचा पाइप', or: 'ପାଣି ପାଇପ' }, { en: 'Extinguisher', hi: 'आग बुझाने का यंत्र', mr: 'आग विझवायचं यंत्र', or: 'ନିଆଁ ଲିଭା ଯନ୍ତ୍ର' }], say: { en: 'I have a red helmet, a hose and a fire extinguisher. Who am I?', hi: 'मेरे पास लाल हेलमेट, पानी का पाइप और आग बुझाने का यंत्र है। मैं कौन हूँ?' } },
  { word: 'FIRE/FIGHTER', hindi: 'दमकलकर्मी', long: 10.4, say: { en: 'This is a firefighter. Firefighters put out fires.', hi: 'यह दमकलकर्मी हैं। वे आग बुझाते हैं।' } },
  { things: [{ en: 'Letter box', hi: 'लेटर बॉक्स', mr: 'पत्रपेटी', or: 'ଡାକବାକ୍ସ' }, { en: 'Bag', hi: 'थैला', mr: 'पिशवी', or: 'ବ୍ୟାଗ' }, { en: 'Letters', hi: 'चिट्ठियाँ', mr: 'पत्रं', or: 'ଚିଠି' }], say: { en: 'I have a letter box, a bag and many letters. Who am I?', hi: 'मेरे पास लेटर बॉक्स, थैला और बहुत सारी चिट्ठियाँ हैं। मैं कौन हूँ?' } },
  { word: 'POSTMAN', hindi: 'डाकिया', long: 9.8, say: { en: 'This is a postman. The postman brings our letters.', hi: 'यह डाकिया हैं। डाकिया हमारी चिट्ठियाँ लाते हैं।' } },
  { word: 'THANK YOU', hindi: 'धन्यवाद', long: 9.4, say: { en: 'When they help us, we say — thank you!', hi: 'जब ये हमारी मदद करें, तो हम कहते हैं — धन्यवाद!' } },
];
/** The game: in every riddle, `cards` from the left (tools/build/chowk-cards.js) and which of them is right. Asked at second FROM, when the three things are out. Written on the screen, never spoken. */
const CARDS = ['daktar', 'guru', 'police', 'kisan', 'agni', 'dakiya'], FROM = 5.3, PLAY = 1.35 + 5.4 + 4.5;
const NAMES = { en: ['Doctor', 'Teacher', 'Police', 'Farmer', 'Firefighter', 'Postman'], hi: ['डॉक्टर', 'शिक्षिका', 'पुलिस', 'किसान', 'दमकलकर्मी', 'डाकिया'], mr: ['डॉक्टर', 'शिक्षिका', 'पोलीस', 'शेतकरी', 'अग्निशमन', 'पोस्टमन'], or: ['ଡାକ୍ତର', 'ଶିକ୍ଷୟିତ୍ରୀ', 'ପୋଲିସ', 'ଚାଷୀ', 'ଅଗ୍ନିଶମ', 'ଡାକବାଲା'] };
const ASK = { en: 'Who am I?', hi: 'मैं कौन हूँ?', mr: 'मी कोण?', or: 'ମୁଁ କିଏ?' }, YES = { en: (n) => `Yes! ${n}!`, hi: (n) => `हाँ! ${n}!`, mr: (n) => `हो! ${n}!`, or: (n) => `ହଁ! ${n}!` }, WRONG = { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' };
const GAME = [
  { cards: ['kisan', 'daktar', 'dakiya'], right: 1 },
  { cards: ['guru', 'agni', 'daktar'], right: 0 },
  { cards: ['dakiya', 'kisan', 'police'], right: 2 },
  { cards: ['daktar', 'kisan', 'agni'], right: 1 },
  { cards: ['agni', 'police', 'guru'], right: 0 },
  { cards: ['police', 'guru', 'dakiya'], right: 2 },
];
const gameOf = (i) => { if (!STEPS[i].things) return {}; const { cards, right } = GAME[(i - 1) / 2], c = cards.map((w) => CARDS.indexOf(w)); if (c[right] !== (i - 1) / 2) throw new Error(`the right card of step ${i + 1} is another helper`); return { game: { from: FROM, until: Math.ceil((FROM + PLAY) * 10) / 10, cards: c, right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: ASK[l], yes: YES[l](NAMES[l][c[right]]), wrong: WRONG[l], names: NAMES[l] }])) } }; };
const plan = { steps: STEPS.map(({ word, hindi, things, long = 0 }, i) => { const g = gameOf(i); return { word, hindi, things, length: Math.max(LEAST[i], long, g.game?.until ?? 0), at: TIMES[`s${String(i + 1).padStart(2, '0')}`], ...g }; }) };

const stage = {
  id: STAGE,
  _comment: 'A round square of an Indian town in warm morning light, for the riddles about our helpers. All that is seen is the lesson\'s own (app/src/builders/chowk.js and its helpers), its sun too goes with the play. WRITTEN BY tools/build/whoami.js: change the place there, not here.',
  sky: { hdri: 'chowk.jpg', intensity: 0.5, _comment: 'The same square all round, for the soft light from it and for the shine in brass and eyes.' },
  sun: { position: '-4 6 5', color: '#ffdca0', intensity: 2.75, _comment: 'Low and golden, from the left behind the child; the play sets it.' },
  light: { sky: '#ccdcff', ground: '#a88057', intensity: 0.8 },
  fog: { color: '#dccfb4', near: 30, far: 120 },
  shadows: true,
  shadow: { extent: 2.9, mapSize: 2048, centre: '0 0.6 -2.0', contact: 0 },
  start: { position: '0 1.02 0', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null), { steps, add } = (old?.steps?.forEach((s, i) => { s.duration = LEAST[i] * 1000; /* the length is set here, not kept from the last time */ }), stepsFor)(LESSON, await loadTables(), old);
for (const [i, s] of STEPS.entries()) if (!s.things) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const play = { id: 'chowkPlay', build: 'chowk', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => add(say, Math.round(plan.steps[i].length * 1000), { show: [play.id], ...(STEPS[i].things ? { audio: undefined } : {}) }));
const lesson = {
  id: LESSON, template: old?.template ?? 'identify', stage: STAGE, music: musicOf('gk-lkg-who-am-i'),
  notes: 'A round town square in morning light (app/stages/chowk.json, app/src/builders/chowk.js). Didi and her small brother Munna go from door to door with a basket of flowers. Each helper has a riddle, in which nothing is spoken (the teacher reads it): somebody moves behind the frosted pane, three things come out from under their covers, three faces ask "Who am I?". Then the door opens and the helper works: the doctor listens to Munna\'s chest, the teacher writes a letter, the police officer stops a car so that the children cross, the farmer pulls a carrot, the firefighter puts a small fire out, the postman brings a letter. At the end each gets a flower: thank you. Words, layout and times come from tools/build/whoami.js and tools/build/whoami-times.json: change them there.',
  objects: [play], steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
