#!/usr/bin/env node
/**
 * Lay the means of communication lesson out as one small play (संदेश नाटक).
 *
 *   node tools/build/communication.js   writes app/stages/sandeshmanch.json
 *                                       and app/lessons/gk-ukg-means-of-communication.json
 *
 * One plain pale blue page, one low stand close to the child, and on it only
 * the thing the voice is naming, big, with the people who use it. A child has
 * drawn a flower for Nani, who lives far away in a little house on a hill at
 * the right; every way of sending news carries the same news to her. The
 * letter goes into the post box and up the road on the postman's bicycle; on
 * the telephone and the mobile they talk; the email is there in a blink; and
 * then Nani walks in herself, and they talk face to face. In between, the
 * child and her grandmother listen to the radio, watch the television and
 * read the newspaper. At the end the seven things stand in a row and each
 * lights and hops as it is named.
 *
 * What happens is app/src/builders/sandeshnatak.js; the people are
 * sandesh-folk.js and the things sandesh-things.js. The words that are hung
 * and WHEN each thing is said, in each language, are here.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (gk-ukg-means-of-communication-s04.mp3): adding or moving a step means
 * recording again from that step on.
 *
 * (The lesson used to be taught in a lane of an old town. That place is still
 * in the app: app/stages/mohallagali.json, commlife.js and comm-plan.js.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'gk-ukg-means-of-communication';
const STAGE = 'sandeshmanch';
const PLAY = 'sandeshPlay';

/** Each name's colour is the colour of its thing, or a little deeper. */
const COLOURS = {
  title: '#6b3fb0', letter: '#d6336c', telephone: '#d2321f', mobile: '#2563c9', radio: '#d9620c',
  television: '#6b46c1', newspaper: '#3b4a63', computer: '#0b8288', talk: '#a82f94',
};

/** The steps, in order: what happens, the name that is hung, how long it lasts at least, what is said. */
const STEPS = [
  {
    act: 'hello', word: 'COMMUNICATION', hindi: 'संचार के साधन', color: COLOURS.title, length: 13500,
    say: { en: 'Hello kids! Today we will learn how we send news and talk to each other. These are the means of communication.', hi: 'नमस्ते बच्चो! आज हम सीखेंगे कि हम एक-दूसरे तक बात और खबर कैसे पहुँचाते हैं। इन्हें संचार के साधन कहते हैं।' },
  },
  {
    act: 'letter', word: 'LETTER', hindi: 'पत्र', color: COLOURS.letter, length: 9000,
    say: { en: 'We write a letter and drop it in the post box. The postman takes it far away.', hi: 'हम पत्र लिखते हैं और उसे लेटरबॉक्स में डालते हैं। डाकिया उसे दूर तक पहुँचाता है।' },
  },
  {
    act: 'telephone', word: 'TELEPHONE', hindi: 'टेलीफ़ोन', color: COLOURS.telephone, length: 9000,
    say: { en: 'On the telephone we can talk to someone far away. Hello, Nani!', hi: 'टेलीफ़ोन पर हम दूर बैठे किसी से बात कर सकते हैं। हैलो नानी!' },
  },
  {
    act: 'mobile', word: 'MOBILE', hindi: 'मोबाइल फ़ोन', color: COLOURS.mobile, length: 9000,
    say: { en: 'A mobile phone goes everywhere with us. We can talk while we walk.', hi: 'मोबाइल फ़ोन हमारे साथ हर जगह जाता है। हम चलते-चलते भी बात कर सकते हैं।' },
  },
  {
    act: 'radio', word: 'RADIO', hindi: 'रेडियो', color: COLOURS.radio, length: 10000,
    say: { en: 'Grandma turns on the radio. We listen to songs and news on the radio.', hi: 'दादी रेडियो चलाती हैं। रेडियो पर हम गाने और समाचार सुनते हैं।' },
  },
  {
    act: 'television', word: 'TELEVISION', hindi: 'टेलीविज़न', color: COLOURS.television, length: 11500,
    say: { en: 'On the television we can see and hear news, stories and cartoons.', hi: 'टेलीविज़न पर हम समाचार, कहानियाँ और कार्टून देख और सुन सकते हैं।' },
  },
  {
    act: 'newspaper', word: 'NEWSPAPER', hindi: 'अख़बार', color: COLOURS.newspaper, length: 9500,
    say: { en: 'Every morning, Grandma reads the news in the newspaper.', hi: 'दादी हर सुबह अख़बार में खबरें पढ़ती हैं।' },
  },
  {
    act: 'computer', word: 'COMPUTER', hindi: 'कंप्यूटर', color: COLOURS.computer, length: 10500,
    say: { en: 'On a computer we can write an email and send it. It reaches in a second!', hi: 'कंप्यूटर पर हम ईमेल लिखकर भेज सकते हैं। वह पल भर में पहुँच जाता है!' },
  },
  {
    act: 'talk', word: 'TALKING', hindi: 'बातचीत', color: COLOURS.talk, length: 9500,
    say: { en: 'And the easiest way of all: we talk to each other, face to face!', hi: 'और सबसे आसान तरीका: हम आमने-सामने एक-दूसरे से बात करते हैं!' },
  },
  {
    act: 'bye', word: 'COMMUNICATION', hindi: 'संचार के साधन', color: COLOURS.title, length: 11000,
    say: { en: 'Letter, telephone, mobile, radio, television, newspaper and computer. These are the means of communication!', hi: 'पत्र, टेलीफ़ोन, मोबाइल, रेडियो, टेलीविज़न, अख़बार और कंप्यूटर। ये हैं संचार के साधन!' },
  },
];

/**
 * When things are said, in seconds from the start of the step's clip, in each
 * language (read off the clips with loudness.py). `word` is when the name is
 * hung. The rest is what each act waits for:
 *
 *   hello       `send` "send news"; `means` "the means of communication"
 *   letter      `drop` "drop it in the post box"; `postman`
 *   telephone   `lift` the receiver; `talk`; `far` "far away"; `hello` "Hello, Nani!"
 *   mobile      `every` "everywhere with us"; `walk` "while we walk"
 *   radio       `on` "turns on"; `songs`; `news`
 *   television  `on`; `news`; `stories`; `cartoons`
 *   newspaper   `sun` "every morning"; `glasses`; `paper` "reads the news in the newspaper"
 *   computer    `write` "write an email"; `send`; `reach` "It reaches in a second"
 *   talk        `face` "face to face"
 *   bye         `names` the seven; `means`
 */
const WHEN = {
  hello: {
    en: { send: 2.8, means: 5.9, word: 6.2 }, hi: { send: 4.6, means: 8.1, word: 8.6 },
    mr: { send: 4.5, means: 9.2, word: 9.5 }, or: { send: 5.0, means: 9.3, word: 9.7 },
  },
  letter: {
    en: { drop: 2.2, postman: 3.75, word: 1.2 }, hi: { drop: 2.6, postman: 4.35, word: 0.6 },
    mr: { drop: 2.2, postman: 4.35, word: 0.4 }, or: { drop: 2.2, postman: 3.75, word: 0.6 },
  },
  telephone: {
    en: { lift: 0.8, talk: 1.6, far: 2.5, hello: 3.85, word: 0.7 }, hi: { lift: 0.6, talk: 2.5, far: 1.4, hello: 4.7, word: 0.35 },
    mr: { lift: 0.6, talk: 2.4, far: 1.6, hello: 3.95, word: 0.3 }, or: { lift: 0.8, talk: 3.2, far: 1.8, hello: 5.65, word: 0.4 },
  },
  mobile: {
    en: { every: 1.95, walk: 3.35, word: 0.5 }, hi: { every: 2.3, walk: 4.0, word: 0.35 },
    mr: { every: 2.1, walk: 3.75, word: 0.3 }, or: { every: 1.9, walk: 3.8, word: 0.4 },
  },
  radio: {
    en: { on: 0.95, songs: 2.95, news: 3.75, word: 1.4 }, hi: { on: 1.2, songs: 3.2, news: 4.0, word: 0.95 },
    mr: { on: 1.0, songs: 3.55, news: 4.6, word: 0.55 }, or: { on: 1.5, songs: 3.9, news: 4.75, word: 1.25 },
  },
  television: {
    en: { on: 0.9, news: 2.95, stories: 4.1, cartoons: 4.8, word: 0.9 }, hi: { on: 0.4, news: 1.4, stories: 2.25, cartoons: 3.2, word: 0.35 },
    mr: { on: 0.3, news: 1.4, stories: 2.35, cartoons: 3.2, word: 0.3 }, or: { on: 0.5, news: 2.1, stories: 2.9, cartoons: 3.8, word: 0.4 },
  },
  newspaper: {
    en: { sun: 0.45, glasses: 1.4, paper: 2.2, word: 3.0 }, hi: { sun: 0.4, glasses: 1.2, paper: 1.9, word: 1.9 },
    mr: { sun: 0.6, glasses: 1.4, paper: 2.15, word: 2.2 }, or: { sun: 1.2, glasses: 2.1, paper: 2.75, word: 2.8 },
  },
  computer: {
    en: { write: 1.5, send: 3.2, reach: 4.7, word: 0.8 }, hi: { write: 1.3, send: 2.4, reach: 4.6, word: 0.4 },
    mr: { write: 1.5, send: 2.1, reach: 3.0, word: 0.4 }, or: { write: 1.6, send: 3.1, reach: 5.9, word: 0.4 },
  },
  talk: {
    en: { face: 3.7, word: 2.5 }, hi: { face: 3.2, word: 4.9 }, mr: { face: 2.95, word: 4.6 }, or: { face: 3.1, word: 4.7 },
  },
  bye: {
    en: { names: [0.45, 1.05, 1.7, 2.5, 3.0, 3.75, 4.75], means: 5.9, word: 6.1 },
    hi: { names: [0.3, 0.85, 1.5, 2.15, 2.85, 3.75, 4.45], means: 5.3, word: 6.1 },
    mr: { names: [0.2, 0.9, 1.8, 2.7, 3.7, 4.65, 5.9], means: 7.0, word: 7.5 },
    or: { names: [0.3, 0.85, 1.75, 2.7, 3.55, 4.5, 5.7], means: 6.9, word: 7.4 },
  },
};

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the means of communication are shown on: one pale blue all round, overhead and underfoot, and nothing in it. The lesson stands one low stand in front of the child, and far off at the right a pale hill with Nani\'s house on it. ' +
    'Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/communication.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.32, _comment: 'Low: it is kept for a little shine on the round heads; a bright sky washes the colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff6e8', intensity: 1.15, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each body throws a short shadow back and to the right.' },
  light: { sky: '#fbfdff', ground: '#dfe6ee', intensity: 0.55 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -2.5', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#cfe4f6', shade: '#3f5a7a', strength: 0 } },
  ],
};

/* ------------------------------------------------------ the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) step(each.say, each.length, { show: [PLAY] });

const plan = { steps: STEPS.map(({ act, word, hindi, color }) => ({ act, word, hindi, color, at: WHEN[act] })) };
const objects = [{ id: PLAY, build: 'sandeshnatak', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The means of communication as one small play on a plain pale blue page (app/stages/sandeshmanch.json): one low stand, a child, the grandmother who lives with her, and Nani, who lives far away in a little house on a hill at the right. The child has drawn a flower for Nani, and every way of sending news carries it. ' +
    'Letter: she writes it, folds it, drops it in the red post box, and the postman rides up the road with it to Nani. Telephone: she lifts the receiver, Nani picks up hers, and they wave. Mobile: out of her pocket, and she talks while she walks. ' +
    'Radio: Grandma turns the knob, notes float out and the child dances; at "news" both lean in and listen. Television: a newsreader, a storybook castle, a cartoon cat. Newspaper: the sun comes up, Grandma puts on her glasses and opens the paper, the child peeps over it. ' +
    'Computer: the child types, the letter comes out of the screen and is on Nani\'s in a blink. Talking: Nani walks in, big and near; they talk face to face, hug, and she is given the drawing. Last, the seven stand in a row and each lights and hops as it is named. ' +
    'What happens is app/src/builders/sandeshnatak.js (with sandesh-folk.js and sandesh-things.js); the words, and when the voice says each thing in each language (WHEN), come from tools/build/communication.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} prop`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
