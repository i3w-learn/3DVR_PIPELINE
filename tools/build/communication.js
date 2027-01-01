#!/usr/bin/env node
/**
 * "How we send news and talk": a girl of six has lost her first tooth, and the news of it goes over a valley to her grandmother in every way there is.
 *
 *   node tools/build/communication.js     rewrites app/stages/khabar.json and app/lessons/gk-ukg-means-of-communication.json
 *
 *   1 hello       she calls it over the valley; Nani cannot hear
 *   2 letter      into the red box; the postman rides through evening, night and morning to Nani
 *   3 telephone   a small light runs along the wire; Nani's telephone rings         4 mobile   fine waves of light, while both walk
 *   5 radio  6 television  7 newspaper  8 computer  9 talking, face to face          10 all seven
 *
 * What is said is not changed by this tool and no step is shorter than it was: both are checked below. When a word is said stands in tools/build/communication-times.json.
 * After some steps one small thing is asked (GAME); it is written, never spoken.
 * Place, things and people: app/src/builders/khabar.js and its helpers.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'gk-ukg-means-of-communication', STAGE = 'khabar', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./communication-times.json', import.meta.url), 'utf8'));
/** How long each step was before (thousandths of a second): none is ever shorter; and how long it is. */
const LEAST = [13500, 9000, 9000, 9000, 10000, 11500, 9500, 10500, 9500, 11000], LONG = [13500, 23500, 11500, 10500, 17500, 18500, 17000, 19000, 13000, 12500];
/** The steps, in order: what happens, the name that is shown, what is said. */
const STEPS = [
  { act: 'hello', word: 'COMMUNICATION', hindi: 'संचार के साधन',
    say: { en: 'Hello kids! Today we will learn how we send news and talk to each other. These are the means of communication.', hi: 'नमस्ते बच्चो! आज हम सीखेंगे कि हम एक-दूसरे तक बात और खबर कैसे पहुँचाते हैं। इन्हें संचार के साधन कहते हैं।' } },
  { act: 'letter', word: 'LETTER', hindi: 'पत्र',
    say: { en: 'We write a letter and drop it in the post box. The postman takes it far away.', hi: 'हम पत्र लिखते हैं और उसे लेटरबॉक्स में डालते हैं। डाकिया उसे दूर तक पहुँचाता है।' } },
  { act: 'telephone', word: 'TELEPHONE', hindi: 'टेलीफ़ोन',
    say: { en: 'On the telephone we can talk to someone far away. Hello, Nani!', hi: 'टेलीफ़ोन पर हम दूर बैठे किसी से बात कर सकते हैं। हैलो नानी!' } },
  { act: 'mobile', word: 'MOBILE', hindi: 'मोबाइल फ़ोन',
    say: { en: 'A mobile phone goes everywhere with us. We can talk while we walk.', hi: 'मोबाइल फ़ोन हमारे साथ हर जगह जाता है। हम चलते-चलते भी बात कर सकते हैं।' } },
  { act: 'radio', word: 'RADIO', hindi: 'रेडियो',
    say: { en: 'Grandma turns on the radio. We listen to songs and news on the radio.', hi: 'दादी रेडियो चलाती हैं। रेडियो पर हम गाने और समाचार सुनते हैं।' } },
  { act: 'television', word: 'TELEVISION', hindi: 'टेलीविज़न',
    say: { en: 'On the television we can see and hear news, stories and cartoons.', hi: 'टेलीविज़न पर हम समाचार, कहानियाँ और कार्टून देख और सुन सकते हैं।' } },
  { act: 'newspaper', word: 'NEWSPAPER', hindi: 'अख़बार',
    say: { en: 'Every morning, Grandma reads the news in the newspaper.', hi: 'दादी हर सुबह अख़बार में खबरें पढ़ती हैं।' } },
  { act: 'computer', word: 'COMPUTER', hindi: 'कंप्यूटर',
    say: { en: 'On a computer we can write an email and send it. It reaches in a second!', hi: 'कंप्यूटर पर हम ईमेल लिखकर भेज सकते हैं। वह पल भर में पहुँच जाता है!' } },
  { act: 'talk', word: 'TALKING', hindi: 'बातचीत',
    say: { en: 'And the easiest way of all: we talk to each other, face to face!', hi: 'और सबसे आसान तरीका: हम आमने-सामने एक-दूसरे से बात करते हैं!' } },
  { act: 'bye', word: 'COMMUNICATION', hindi: 'संचार के साधन',
    say: { en: 'Letter, telephone, mobile, radio, television, newspaper and computer. These are the means of communication!', hi: 'पत्र, टेलीफ़ोन, मोबाइल, रेडियो, टेलीविज़न, अख़बार और कंप्यूटर। ये हैं संचार के साधन!' } },
];

/** What is on the cards, by its place on the sheet of pictures (app/assets/textures/khabar_cards.webp). */
const CARDS = ['letter', 'ball', 'shoe', 'radio', 'newspaper', 'television', 'mobile', 'bus', 'email'];
const NAMES = {
  en: ['Letter', 'Ball', 'Shoe', 'Radio', 'Newspaper', 'Television', 'Mobile', 'Bus', 'Email'], hi: ['पत्र', 'गेंद', 'जूता', 'रेडियो', 'अख़बार', 'टेलीविज़न', 'मोबाइल', 'बस', 'ईमेल'],
  mr: ['पत्र', 'चेंडू', 'बूट', 'रेडिओ', 'वर्तमानपत्र', 'टेलिव्हिजन', 'मोबाइल', 'बस', 'ईमेल'], or: ['ଚିଠି', 'ବଲ୍', 'ଜୋତା', 'ରେଡିଓ', 'ଖବରକାଗଜ', 'ଟେଲିଭିଜନ', 'ମୋବାଇଲ', 'ବସ୍', 'ଇମେଲ'],
};
const GAME = {
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  2: { from: 13.6, cards: ['ball', 'letter', 'shoe'], right: 1, ask: { en: 'What do we drop in the post box?', hi: 'लेटरबॉक्स में हम क्या डालते हैं?', mr: 'पत्रपेटीत आपण काय टाकतो?', or: 'ଡାକବାକ୍ସରେ ଆମେ କ’ଣ ପକାଉ?' }, yes: { en: 'Yes! A letter!', hi: 'हाँ! पत्र!', mr: 'हो! पत्र!', or: 'ହଁ! ଚିଠି!' } },
  5: { from: 7.6, cards: ['newspaper', 'letter', 'radio'], right: 2, ask: { en: 'What do we only listen to?', hi: 'हम सिर्फ़ क्या सुनते हैं?', mr: 'आपण फक्त काय ऐकतो?', or: 'ଆମେ କେବଳ କ’ଣ ଶୁଣୁ?' }, yes: { en: 'Yes! The radio!', hi: 'हाँ! रेडियो!', mr: 'हो! रेडिओ!', or: 'ହଁ! ରେଡିଓ!' } },
  6: { from: 8.6, cards: ['television', 'letter', 'radio'], right: 0, ask: { en: 'Where can we see and hear stories?', hi: 'कहानियाँ कहाँ देखते और सुनते हैं?', mr: 'गोष्टी कुठे बघतो आणि ऐकतो?', or: 'ଗପ କେଉଁଠି ଦେଖୁ ଓ ଶୁଣୁ?' }, yes: { en: 'Yes! On television!', hi: 'हाँ! टेलीविज़न पर!', mr: 'हो! टेलिव्हिजनवर!', or: 'ହଁ! ଟେଲିଭିଜନରେ!' } },
  7: { from: 7.1, cards: ['radio', 'newspaper', 'mobile'], right: 1, ask: { en: 'What does Grandma read?', hi: 'दादी क्या पढ़ती हैं?', mr: 'आजी काय वाचते?', or: 'ଜେଜେମା କ’ଣ ପଢ଼ନ୍ତି?' }, yes: { en: 'Yes! The newspaper!', hi: 'हाँ! अख़बार!', mr: 'हो! वर्तमानपत्र!', or: 'ହଁ! ଖବରକାଗଜ!' } },
  8: { from: 9.1, cards: ['bus', 'letter', 'email'], right: 2, ask: { en: 'What is there in a second?', hi: 'पल भर में क्या पहुँचता है?', mr: 'क्षणात काय पोहोचते?', or: 'ପଲକରେ କ’ଣ ପହଞ୍ଚେ?' }, yes: { en: 'Yes! An email!', hi: 'हाँ! ईमेल!', mr: 'हो! ईमेल!', or: 'ହଁ! ଇମେଲ!' } },
};
const gameOf = (n) => { const g = GAME[n]; return { cards: g.cards.map((w) => CARDS.indexOf(w)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: NAMES[l] }])) }; };
const plan = { steps: STEPS.map(({ act, word, hindi }, i) => ({ word, hindi, length: LONG[i] / 1000, at: TIMES[act], ...(GAME[i + 1] ? { yours: Object.fromEntries(LANGS.map((l) => [l, GAME[i + 1].from])), game: gameOf(i + 1) } : {}) })) };

const stage = {
  id: STAGE,
  _comment: 'A town house with a red post box on the left, a grandmother\'s house in the hills on the right, and a wide valley with fields, a river and a road between them, for the lesson about the means of communication. All that is seen is the lesson\'s own (app/src/builders/khabar.js and its helpers), which also turns the light from morning to night and puts it back when it ends. WRITTEN BY tools/build/communication.js: change the place there, not here.',
  sky: { hdri: 'kutumb.jpg', intensity: 0.4, _comment: 'Only for the shine in glass, steel and eyes: the sky that is seen is the play\'s.' },
  sun: { position: '-8 5 6', color: '#ffe2b4', intensity: 3, _comment: 'Turned by the play from step to step.' },
  light: { sky: '#bcd3f2', ground: '#a89a68', intensity: 0.8 },
  fog: { color: '#b7cbd6', near: 13, far: 95 },
  shadows: true, shadow: { extent: 7, mapSize: 2048, centre: '0 1 -3.6', contact: 0 }, start: { position: '0 1.15 0', facing: 0 }, props: [],
};

const tables = await loadTables(), file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8')), PLAY = 'khabarPlay', { steps, add } = stepsFor(LESSON, tables, old);
STEPS.forEach((s, i) => { if (LONG[i] < LEAST[i]) throw new Error(`step ${i + 1} would be shorter than it was`); add(s.say, LONG[i], { show: [PLAY] }); });
steps.forEach((s, i) => { const was = old.steps[i]; if (s.audio !== was.audio || JSON.stringify(s.text ?? s.say) !== JSON.stringify(was.text ?? was.say)) throw new Error(`step ${i + 1} would change what is said`); });
const lesson = {
  ...old, id: LESSON, template: 'identify', stage: STAGE, music: musicOf('gk-ukg-means-of-communication'),
  notes:
    'A girl of six has lost her first tooth, and the news of it goes over a valley (app/stages/khabar.json, app/src/builders/khabar.js) to her grandmother, Nani, in every way there is. Step 1: she calls, Nani cannot hear. Step 2: the letter falls into the red box and the postman rides with it through evening, night and morning. Step 3: a small light runs along the telephone wire. Step 4: fine warm waves go from mobile to mobile while both walk. Step 5: Nani turns the knob of the radio, waves come from a tower far away, both dance. Step 6: a play of paper puppets on television, seen in both homes. Step 7: the girl\'s picture is in the newspaper. Step 8: an email is a bird of light that is there in one second. Step 9: a bus brings her; they talk face to face and hold each other. Step 10: all seven things on a low wall, each lit at its name. After steps 2, 5, 6, 7 and 8 one small thing is asked in writing; each right answer lights a part of the lamps between the houses. ' +
    'Words, layout and times come from tools/build/communication.js and tools/build/communication-times.json: change them there.',
  objects: [{ id: PLAY, build: 'khabar', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
