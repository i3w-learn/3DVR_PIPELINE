#!/usr/bin/env node
/**
 * "Monuments of India": a girl and her little brother go through an album, and each picture becomes the place itself.
 *
 *   node tools/build/monuments.js     rewrites app/stages/dharohar.json and app/lessons/gk-ukg-monuments.json
 *
 *   1 a small station   dawn: the album stands on a tin trunk, its five brown pictures come awake one after another
 *   2 TAJ MAHAL         first sun: pink, then white at "white marble"; the long pool holds its picture, a drop falls and it trembles
 *   3 QUTUB MINAR       morning: light climbs it at "up, up, up"; the boy looks so high that his hat falls; a paper kite, parrots
 *   4 INDIA GATE        a calm afternoon: a marigold is laid on a low stone; both stand still
 *   5 CHARMINAR         evening, lamps, bangles: light runs up the four minarets at "one, two, three, four"
 *   6 GATEWAY OF INDIA  sunset on the harbour: a road of light, wooden boats with lanterns, pigeons
 *   7 at home           night: a wrapper goes into the bin, the five stand small on the sill
 *
 * What is said is not changed by this tool and no step is shorter than it was. After steps 2, 3, 5, 6 and 7 one small thing is asked (GAME); it is written, never spoken.
 * WHEN each word is said is in TIMES, for each language, read off the clips. Buildings, places and children: app/src/builders/dharohar.js and its helpers.
 * The words are written HERE in English and Hindi (`say`); Marathi and Odia come from raw/translations/.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'gk-ukg-monuments', STAGE = 'dharohar', LANGS = ['en', 'hi', 'mr', 'or'];
/** Which word each number of TIMES is, step by step. */
const WORDS = [['see', 'name', 'go'], ['name', 'city', 'stone', 'people'], ['name', 'city', 'tall', 'up1', 'up2', 'up3'], ['name', 'city', 'arch', 'think', 'brave'], ['name', 'city', 'four', 'one', 'two', 'three', 'fourth'], ['name', 'city', 'sea', 'boats'], ['name', 'treasure', 'clean', 'never', 'bye']];
const TIMES = {
  en: [[2.4, 4.6, 6.0], [0.8, 2.1, 3.85, 5.15], [1.0, 2.05, 3.3, 4.9, 5.5, 6.25], [1.0, 1.85, 3.1, 4.5, 5.4], [0.8, 2.15, 3.95, 6.35, 6.85, 7.35, 7.75], [0.95, 2.4, 3.9, 5.1], [0.4, 1.6, 2.75, 3.85, 5.3]],
  hi: [[2.5, 5.05, 6.35], [0.55, 1.65, 3.05, 5.75], [0.9, 2.15, 3.5, 5.7, 6.3, 6.9], [0.5, 1.85, 3.4, 5.6, 6.6], [0.6, 1.7, 3.2, 6.7, 7.15, 7.9, 8.35], [0.6, 2.35, 3.9, 5.95], [0.3, 1.1, 2.5, 4.3, 7.2]],
  mr: [[3.0, 5.85, 7.4], [0.6, 1.7, 2.95, 6.0], [0.6, 2.05, 3.6, 7.0, 7.45, 7.85], [0.5, 2.05, 3.5, 5.6, 6.7], [0.5, 1.6, 3.2, 6.9, 7.7, 8.2, 8.55], [0.65, 2.75, 4.1, 6.75], [0.3, 1.3, 3.1, 5.4, 7.2]],
  or: [[3.6, 7.05, 9.2], [0.75, 1.95, 3.4, 5.7], [0.8, 1.9, 3.3, 5.95, 7.35, 8.25], [0.7, 2.25, 4.0, 5.65, 7.1], [0.75, 1.7, 3.1, 7.0, 7.5, 7.95, 8.55], [0.8, 2.25, 3.95, 6.6], [0.3, 1.25, 2.4, 4.4, 6.75]],
};

/** No step is ever shorter than this (thousandths of a second); a step that asks something lasts until it is answered. */
const LEAST = [13500, 10500, 11000, 12500, 11500, 11500, 10500], ASKS = 10;
const STEPS = [
  { word: 'MONUMENTS', hindi: 'स्मारक', say: { en: 'Hello kids! India has many beautiful old buildings. We call them monuments. Let us go and see them!', hi: 'नमस्ते बच्चो! भारत में बहुत सी सुंदर पुरानी इमारतें हैं। इन्हें स्मारक कहते हैं। चलो, इन्हें देखने चलें!' } },
  { word: 'TAJ MAHAL', city: 'AGRA', hindi: 'ताजमहल', say: { en: 'This is the Taj Mahal, in Agra. It is made of white marble. People come from all over the world to see it.', hi: 'यह ताजमहल है, आगरा में। यह सफ़ेद संगमरमर से बना है। इसे देखने दुनिया भर से लोग आते हैं।' } },
  { word: 'QUTUB MINAR', city: 'DELHI', hindi: 'क़ुतुब मीनार', say: { en: 'This is the Qutub Minar, in Delhi. It is a very, very tall tower. Look up, up, up!', hi: 'यह क़ुतुब मीनार है, दिल्ली में। यह बहुत, बहुत ऊँची मीनार है। ऊपर देखो, ऊपर, ऊपर!' } },
  { word: 'INDIA GATE', city: 'DELHI', hindi: 'इंडिया गेट', say: { en: 'This is India Gate, in Delhi. It is a big arch. It helps us remember our brave soldiers.', hi: 'यह इंडिया गेट है, दिल्ली में। यह एक बड़ा दरवाज़ा है। यह हमें हमारे बहादुर सैनिकों की याद दिलाता है।' } },
  { word: 'CHARMINAR', city: 'HYDERABAD', hindi: 'चारमीनार', say: { en: 'This is the Charminar, in Hyderabad. Char means four. Count its four minarets: one, two, three, four!', hi: 'यह चारमीनार है, हैदराबाद में। चार यानी चार। इसकी चार मीनारें गिनो: एक, दो, तीन, चार!' } },
  { word: 'GATEWAY OF_INDIA', city: 'MUMBAI', hindi: 'गेटवे ऑफ़ इंडिया', say: { en: 'This is the Gateway of India, in Mumbai. It stands by the sea, and boats sail past it.', hi: 'यह गेटवे ऑफ़ इंडिया है, मुंबई में। यह समुद्र के किनारे खड़ा है, और इसके पास से नावें जाती हैं।' } },
  { word: 'MONUMENTS', hindi: 'स्मारक', say: { en: 'Monuments are our treasure. We keep them clean, and we never write on them. Bye bye, kids!', hi: 'स्मारक हमारा ख़ज़ाना हैं। हम इन्हें साफ़ रखते हैं, और इन पर कभी कुछ नहीं लिखते। बाय बाय, बच्चो!' } },
];
/** What is on the cards, by its place on the sheet of pictures (app/assets/textures/dharohar_cards.webp, five by four); the first five are also the pictures of the album. */
const CARDS = ['taj', 'minar', 'dwar', 'minara', 'tat', 'marble', 'wood', 'grass', 'three', 'four', 'five', 'sea', 'forest', 'hill', 'bin', 'floor', 'water'];
const NAMES = {
  en: ['Taj Mahal', 'Qutub Minar', 'India Gate', 'Charminar', 'Gateway', 'Marble', 'Wood', 'Grass', '3', '4', '5', 'By the sea', 'In the forest', 'On a hill', 'In the bin', 'On the floor', 'In the water'],
  hi: ['ताजमहल', 'क़ुतुब मीनार', 'इंडिया गेट', 'चारमीनार', 'गेटवे', 'संगमरमर', 'लकड़ी', 'घास', '3', '4', '5', 'समुद्र के पास', 'जंगल में', 'पहाड़ पर', 'कूड़ेदान में', 'ज़मीन पर', 'पानी में'],
  mr: ['ताजमहाल', 'कुतुब मिनार', 'इंडिया गेट', 'चारमिनार', 'गेटवे', 'संगमरवर', 'लाकूड', 'गवत', '3', '4', '5', 'समुद्राजवळ', 'जंगलात', 'डोंगरावर', 'कचरापेटीत', 'जमिनीवर', 'पाण्यात'],
  or: ['ତାଜମହଲ', 'କୁତବ ମିନାର', 'ଇଣ୍ଡିଆ ଗେଟ୍', 'ଚାରମିନାର', 'ଗେଟୱେ', 'ମାର୍ବଲ', 'କାଠ', 'ଘାସ', '3', '4', '5', 'ସମୁଦ୍ର କୂଳରେ', 'ଜଙ୍ଗଲରେ', 'ପାହାଡ଼ ଉପରେ', 'ଡଷ୍ଟବିନରେ', 'ତଳେ', 'ପାଣିରେ'],
};
const GAME = {
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  2: { from: 9.6, cards: ['wood', 'marble', 'grass'], right: 1, ask: { en: 'What is it made of?', hi: 'यह किससे बना है?', mr: 'हे कशापासून बनले आहे?', or: 'ଏହା କେଉଁଥିରେ ତିଆରି?' }, yes: { en: 'Yes! White marble!', hi: 'हाँ! सफ़ेद संगमरमर!', mr: 'हो! पांढरा संगमरवर!', or: 'ହଁ! ଧଳା ମାର୍ବଲ!' } },
  3: { from: 9.8, cards: ['minar', 'dwar', 'tat'], right: 0, ask: { en: 'Which is the tallest?', hi: 'सबसे ऊँचा कौन-सा है?', mr: 'सर्वात उंच कोणते?', or: 'ସବୁଠାରୁ ଉଚ୍ଚ କେଉଁଟି?' }, yes: { en: 'Yes! The Qutub Minar!', hi: 'हाँ! क़ुतुब मीनार!', mr: 'हो! कुतुब मिनार!', or: 'ହଁ! କୁତବ ମିନାର!' } },
  5: { from: 10.4, cards: ['three', 'five', 'four'], right: 2, ask: { en: 'How many minarets?', hi: 'कितनी मीनारें हैं?', mr: 'किती मिनार आहेत?', or: 'କେତୋଟି ମିନାର ଅଛି?' }, yes: { en: 'Yes! Four!', hi: 'हाँ! चार!', mr: 'हो! चार!', or: 'ହଁ! ଚାରି!' } },
  6: { from: 9.8, cards: ['sea', 'forest', 'hill'], right: 0, ask: { en: 'Where does it stand?', hi: 'यह कहाँ खड़ा है?', mr: 'हे कुठे उभे आहे?', or: 'ଏହା କେଉଁଠି ଅଛି?' }, yes: { en: 'Yes! By the sea!', hi: 'हाँ! समुद्र के पास!', mr: 'हो! समुद्राजवळ!', or: 'ହଁ! ସମୁଦ୍ର କୂଳରେ!' } },
  7: { from: 9.2, cards: ['floor', 'bin', 'water'], right: 1, ask: { en: 'Where does rubbish go?', hi: 'कूड़ा कहाँ डालें?', mr: 'कचरा कुठे टाकायचा?', or: 'ଅଳିଆ କେଉଁଠି ପକାଇବା?' }, yes: { en: 'Yes! In the bin!', hi: 'हाँ! कूड़ेदान में!', mr: 'हो! कचरापेटीत!', or: 'ହଁ! ଡଷ୍ଟବିନରେ!' } },
};
const gameOf = (n) => { const g = GAME[n]; return { cards: g.cards.map((w) => CARDS.indexOf(w)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: NAMES[l] }])) }; };
const lengths = LEAST.map((l, i) => (GAME[i + 1] ? Math.max(l, Math.round((GAME[i + 1].from + ASKS) * 1000)) : l));
const plan = { steps: STEPS.map(({ word, city, hindi }, i) => ({ word, ...(city ? { city } : {}), hindi, length: lengths[i] / 1000, at: Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(TIMES[l][i].map((v, k) => [WORDS[i][k], v]))])), ...(GAME[i + 1] ? { yours: Object.fromEntries(LANGS.map((l) => [l, GAME[i + 1].from])), game: gameOf(i + 1) } : {}) })) };

const stage = {
  id: STAGE,
  _comment: 'Five monuments of India at their true size, each in its own hour, with a small station at dawn before them and a window at night after them. All that is seen is the lesson\'s own (app/src/builders/dharohar.js and its helpers), which also turns the light from place to place and puts it back when it ends. WRITTEN BY tools/build/monuments.js: change the place there, not here.',
  sky: { hdri: 'kutumb.jpg', intensity: 0.4, _comment: 'Only for the shine in marble, brass and eyes: the sky that is seen is the play\'s.' },
  sun: { position: '-7 7 7', color: '#ffe2b4', intensity: 3, _comment: 'Turned by the play from step to step.' },
  light: { sky: '#bcd3f2', ground: '#b39a74', intensity: 0.9 },
  shadows: true, shadow: { extent: 4, mapSize: 1024, centre: '1.2 0.6 -2', contact: 0 }, start: { position: '0 1.15 0', facing: 0 }, props: [],
};
const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8')), { steps, add } = stepsFor(LESSON, await loadTables(), old), play = { id: 'dharoharPlay', build: 'dharohar', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
for (const [i, s] of STEPS.entries()) { add(s.say, lengths[i], { show: [play.id] }); const now = steps[i], was = old.steps[i]; now.duration = lengths[i]; for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, now.audio)); if (now.audio !== was.audio || JSON.stringify(now.script) !== JSON.stringify(was.script)) throw new Error(`step ${i + 1} would change what is said`); if (now.duration < LEAST[i]) throw new Error(`step ${i + 1} would be shorter than it was`); }
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('gk-ukg-monuments'),
  notes:
    'Monuments of India at their true size (app/stages/dharohar.json, app/src/builders/dharohar.js). A girl of six and her little brother go through an album at a small station at dawn; its five brown pictures come awake. Then each place itself: the TAJ MAHAL at first sun, pink and then white at "white marble", its picture in the long pool until a drop falls; ' +
    'the QUTUB MINAR in the morning, light climbing it at "up, up, up", the boy looking so high that his hat falls; INDIA GATE in a calm afternoon, a marigold laid on a low stone (no flame: it was moved in January 2022); the CHARMINAR in the evening, light running up its four minarets as they are counted; the GATEWAY OF INDIA at sunset with wooden boats and lanterns. ' +
    'Last, a window at night: the wrapper goes into the bin and the five stand small on the sill. After steps 2, 3, 5, 6 and 7 a small question is written (never spoken) with three cards; the right one answers by itself if nobody chooses. Words, layout and times come from tools/build/monuments.js: change them there.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
