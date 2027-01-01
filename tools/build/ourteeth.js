#!/usr/bin/env node
/**
 * Lay "Our teeth" out: a girl who has lost a milk tooth visits a kind dentist in a sunny clinic, and brushes at home, morning and night.
 *
 *   node tools/build/ourteeth.js     writes app/stages/muskaan.json and app/lessons/evs-ukg-our-teeth.json
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was: both are checked below. When a word is said, in each language, stands in
 * tools/build/teeth-times.json; every act goes by that. What is seen: app/src/builders/muskaan.js and its helpers. Shapes and pictures: tools/build/muskaan-*.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-ukg-our-teeth', STAGE = 'muskaan', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./teeth-times.json', import.meta.url), 'utf8'));

/** How long each step stays up in milliseconds, the word that stands there (`/` begins a second line), its Hindi, and what is said. */
const STEPS = [
  [10500, 'TEETH', 'दाँत', { en: 'Hello kids! Welcome to the tooth clinic. Today we will learn about our teeth!', hi: 'नमस्ते बच्चो! दाँतों के क्लिनिक में आपका स्वागत है। आज हम अपने दाँतों के बारे में सीखेंगे!' }],
  [13000, 'MILK/TEETH', 'दूध के दाँत', { en: 'Little children have milk teeth. When we grow up, a milk tooth falls out, and a new, strong tooth grows in its place.', hi: 'छोटे बच्चों के दूध के दाँत होते हैं। जब हम बड़े होते हैं, तो दूध का दाँत गिर जाता है, और उसकी जगह नया, मज़बूत दाँत आता है।' }],
  [9500, 'FRONT/TEETH', 'आगे के दाँत', { en: 'Our front teeth are sharp. They cut and bite our food, like this apple!', hi: 'हमारे आगे के दाँत तेज़ होते हैं। वे खाना काटते हैं, जैसे यह सेब!' }],
  [9000, 'BACK/TEETH', 'दाढ़ें', { en: 'Our back teeth are big and flat. They chew and grind our food.', hi: 'हमारी दाढ़ें बड़ी और चपटी होती हैं। वे खाने को चबाती और पीसती हैं।' }],
  [11000, 'BRUSH', 'ब्रश', { en: 'We brush our teeth two times a day: in the morning, and at night before we sleep.', hi: 'हम दिन में दो बार ब्रश करते हैं: सुबह, और रात को सोने से पहले।' }],
  [12500, 'UP AND/DOWN', 'ऊपर-नीचे', { en: 'Brush gently, up and down, and round and round. Brush every tooth!', hi: 'धीरे-धीरे ब्रश करो, ऊपर-नीचे, और गोल-गोल। हर दाँत को ब्रश करो!' }],
  [12000, 'RINSE', 'कुल्ला', { en: 'Then we rinse our mouth with clean water, and spit it out.', hi: 'फिर हम साफ़ पानी से कुल्ला करते हैं, और पानी बाहर थूक देते हैं।' }],
  [11500, 'SWEETS', 'मिठाई', { en: 'Too many sweets and toffees hurt our teeth. Oh no, the tooth is sad!', hi: 'बहुत ज़्यादा मिठाई और टॉफ़ी हमारे दाँतों को खराब करती हैं। अरे, दाँत उदास हो गया!' }],
  [9500, 'FRUIT AND/VEGETABLES', 'फल और सब्ज़ियाँ', { en: 'Fruits and vegetables keep our teeth strong. Look, the tooth is happy again!', hi: 'फल और सब्ज़ियाँ हमारे दाँतों को मज़बूत रखते हैं। देखो, दाँत फिर से खुश है!' }],
  [12000, 'DENTIST', 'दाँतों की डॉक्टर', { en: 'We visit the dentist to check our teeth. Open wide! Your teeth are healthy.', hi: 'हम दाँत दिखाने डॉक्टर के पास जाते हैं। मुँह खोलो! तुम्हारे दाँत स्वस्थ हैं।' }],
  [10000, 'SMILE', 'मुस्कान', { en: 'Brush every day, eat good food, and smile! Bye bye, kids!', hi: 'रोज़ ब्रश करो, अच्छा खाना खाओ, और मुस्कुराओ! बाय-बाय, बच्चो!' }],
];
/** What the steps lasted before; none may become shorter. */
const LEAST = [10500, 13000, 9500, 9000, 11000, 12500, 12000, 11500, 9500, 12000, 10000];
/** What is on the cards, by its place on the sheet of pictures (app/assets/textures/muskaancards.webp, tools/build/muskaan-cards.js). */
const CARDS = ['front', 'back', 'tongue', 'one', 'two', 'five', 'water', 'milk', 'juice', 'carrot', 'toffee', 'lollipop', 'dentist', 'driver', 'cook'];
const NAMES = {
  en: ['Front teeth', 'Back teeth', 'Tongue', '1', '2', '5', 'Water', 'Milk', 'Juice', 'Carrot', 'Toffee', 'Lollipop', 'Dentist', 'Driver', 'Cook'],
  hi: ['आगे के दाँत', 'दाढ़ें', 'जीभ', '1', '2', '5', 'पानी', 'दूध', 'रस', 'गाजर', 'टॉफ़ी', 'लॉलीपॉप', 'दाँतों की डॉक्टर', 'ड्राइवर', 'रसोइया'],
  mr: ['पुढचे दात', 'दाढा', 'जीभ', '1', '2', '5', 'पाणी', 'दूध', 'रस', 'गाजर', 'टॉफी', 'लॉलीपॉप', 'दातांच्या डॉक्टर', 'चालक', 'स्वयंपाकी'],
  or: ['ଆଗ ଦାନ୍ତ', 'ପଛ ଦାନ୍ତ', 'ଜିଭ', '1', '2', '5', 'ପାଣି', 'କ୍ଷୀର', 'ରସ', 'ଗାଜର', 'ଟଫି', 'ଲଲିପପ୍', 'ଦାନ୍ତ ଡାକ୍ତର', 'ଡ୍ରାଇଭର', 'ରୋଷେୟା'],
};
/** After five of the steps one small thing is asked; it is written, never spoken. `after`: [a moment of the step, how many seconds later] - the turn begins when all of them are over. */
const GAME = {
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  3: { after: [['end', 1.3], ['bite', 2.9]], cards: ['back', 'front', 'tongue'], right: 1, ask: { en: 'Which teeth bite the apple?', hi: 'कौन से दाँत सेब काटते हैं?', mr: 'कोणते दात सफरचंद चावतात?', or: 'କେଉଁ ଦାନ୍ତ ସେଓ କାମୁଡ଼େ?' }, yes: { en: 'Yes! The front teeth!', hi: 'हाँ! आगे के दाँत!', mr: 'हो! पुढचे दात!', or: 'ହଁ! ଆଗ ଦାନ୍ତ!' } },
  5: { after: [['end', 1.4]], cards: ['one', 'five', 'two'], right: 2, ask: { en: 'How often do we brush in a day?', hi: 'हम दिन में कितनी बार ब्रश करते हैं?', mr: 'आपण दिवसातून किती वेळा ब्रश करतो?', or: 'ଆମେ ଦିନରେ କେତେ ଥର ବ୍ରଶ କରୁ?' }, yes: { en: 'Yes! Two times!', hi: 'हाँ! दो बार!', mr: 'हो! दोन वेळा!', or: 'ହଁ! ଦୁଇ ଥର!' } },
  7: { after: [['spit', 5.4]], cards: ['water', 'milk', 'juice'], right: 0, ask: { en: 'What do we rinse with?', hi: 'हम कुल्ला किससे करते हैं?', mr: 'आपण चूळ कशाने भरतो?', or: 'ଆମେ କେଉଁଥିରେ କୁଳି କରୁ?' }, yes: { en: 'Yes! Clean water!', hi: 'हाँ! साफ़ पानी!', mr: 'हो! स्वच्छ पाणी!', or: 'ହଁ! ସଫା ପାଣି!' } },
  9: { after: [['end', 1.5]], cards: ['toffee', 'carrot', 'lollipop'], right: 1, ask: { en: 'What keeps teeth strong?', hi: 'दाँतों को मज़बूत क्या रखता है?', mr: 'दात मजबूत कशाने राहतात?', or: 'ଦାନ୍ତକୁ ମଜବୁତ କଣ ରଖେ?' }, yes: { en: 'Yes! The carrot!', hi: 'हाँ! गाजर!', mr: 'हो! गाजर!', or: 'ହଁ! ଗାଜର!' } },
  10: { after: [['end', 1.4], ['healthy', 2.7]], cards: ['driver', 'cook', 'dentist'], right: 2, ask: { en: 'Who checks our teeth?', hi: 'हमारे दाँत कौन देखता है?', mr: 'आपले दात कोण तपासतं?', or: 'ଆମ ଦାନ୍ତ କିଏ ଦେଖେ?' }, yes: { en: 'Yes! The dentist!', hi: 'हाँ! दाँतों की डॉक्टर!', mr: 'हो! दातांच्या डॉक्टर!', or: 'ହଁ! ଦାନ୍ତ ଡାକ୍ତର!' } },
};
const timesOf = (n) => TIMES[`s${String(n).padStart(2, '0')}`], yoursOf = (n) => Object.fromEntries(LANGS.map((l) => [l, Math.max(...GAME[n].after.map(([w, more]) => timesOf(n)[w][l] + more))]));
const gameOf = (n) => { const g = GAME[n]; return { cards: g.cards.map((w) => CARDS.indexOf(w)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: NAMES[l] }])) }; };
/** A step with a game lasts so long that in every language ten seconds are left for it. */
for (const [i, s] of STEPS.entries()) if (GAME[i + 1]) s[0] = Math.max(s[0], Math.ceil((Math.max(...Object.values(yoursOf(i + 1))) + 10.4) * 10) * 100);
const plan = { steps: STEPS.map(([length, word, hindi], i) => ({ word, hindi, length: length / 1000, at: timesOf(i + 1), ...(GAME[i + 1] ? { yours: yoursOf(i + 1), game: gameOf(i + 1) } : {}) })) };

const stage = {
  id: STAGE,
  _comment: 'The clinic and the bathroom of "Our teeth". All that is seen is the lesson\'s own (app/src/builders/muskaan.js and its helpers), which also turns the light and puts it back when it ends. WRITTEN BY tools/build/ourteeth.js: change the place there, not here.',
  sky: { hdri: 'muskaan.jpg', intensity: 0.45, _comment: 'Only for the shine in porcelain, brass, water and eyes.' },
  sun: { position: '-8 4 4', color: '#ffd494', intensity: 3, _comment: 'Low, through the windows of the left wall. Set by the play.' },
  light: { sky: '#e8ecf2', ground: '#e6cda6', intensity: 1.15 },
  shadows: true,
  shadow: { extent: 2.7, mapSize: 2048, centre: '0 0.9 -1.9', contact: 0 },
  start: { position: '0 1.15 0', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8')); old.steps.forEach((s, i) => { s.duration = STEPS[i][0]; });
const { steps, add } = stepsFor(LESSON, await loadTables(), old);
for (const i of STEPS.keys()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const play = { id: 'muskaan', build: 'muskaan', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
for (const [length, , , say] of STEPS) add(say, length, { show: [play.id] });
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('evs-ukg-our-teeth'),
  notes: 'A girl who has just lost a milk tooth visits a kind dentist (app/stages/muskaan.json, app/src/builders/muskaan.js). A great porcelain model of a child\'s twenty milk teeth shows how one falls and a larger one grows, which teeth bite and which grind; at home she brushes in the morning and at night. Words and times come from tools/build/ourteeth.js and tools/build/teeth-times.json: change them there.',
  objects: [play], steps,
};
for (const [i, s] of steps.entries()) { const before = old.steps[i]; if (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i]) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
