#!/usr/bin/env node
/**
 * Lay out the feelings lesson: one girl, one day, six feelings, each with its reason.
 *
 *   node tools/build/feelings.js    writes app/stages/manrang.json
 *                                   and app/lessons/eng-nur-feelings.json
 *
 * She is at home, on the open veranda, the paved yard behind her, and the day
 * goes by: a bright afternoon, gold light, clouds, a storm with rain, a washed
 * sky in the puddles, dusk with a lamp, night. In it
 *
 *   1 FEELINGS   she walks in, waves, and shows three of her faces
 *   2 HAPPY      her grandfather gives her a gift
 *   3 SAD        the scoop slides off her cone and falls; her mother hugs her
 *   4 ANGRY      a ball knocks her tower down; a deep breath, sorry, and they build again
 *   5 SCARED     far thunder, soft lightning, rain; her teddy, and a hand to hold
 *   6 SURPRISED  a rabbit on a spring; then she runs out and jumps by the puddle
 *   7 SLEEPY     a yawn, a rubbed eye, and to bed under the first stars
 *   8            how do YOU feel today? Six balloons, and any of them is right
 *
 * THE GAME. After each of the scenes 2 to 7 it is the child's turn: "How does
 * she feel?", three cards with her face, and the right one sends a balloon of
 * that feeling's colour to the bunch on the veranda's post. Its texts are
 * written, not spoken: GAME below, all languages in one table.
 *
 * What happens is app/src/builders/manghar.js; the house and the water are
 * manghar-place.js, the sky manghar-sky.js, the things and how they fall
 * manghar-things.js, the cards and balloons mankhel.js. The words that are
 * hung, and WHEN each thing is said in each language, are here.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Marathi and
 * Odia come from raw/translations/, as for every lesson.
 *
 * (The lesson used to be one girl on a plain page: manbhav.js, still in the app.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-nur-feelings';
const STAGE = 'manrang';
const PLAY = 'feelingsPlay';

/** Each step in order: what happens (`act`), its line, its word with the Hindi and the colour of the word, and how long it is. */
const STEPS = [
  {
    act: 'hello', word: 'FEELINGS', hindi: 'भावनाएँ', color: '#e8622c', long: 12000,
    say: { en: 'Hello kids! Today we will learn about feelings.', hi: 'नमस्ते बच्चो! आज हम भावनाओं के बारे में सीखेंगे।' },
  },
  {
    act: 'happy', word: 'HAPPY', hindi: 'खुश', color: '#d95f00', long: 19500,
    say: { en: 'She got a gift. She feels happy!', hi: 'उसे एक तोहफ़ा मिला। वह खुश है!' },
  },
  {
    act: 'sad', word: 'SAD', hindi: 'उदास', color: '#1f5fb8', long: 19500,
    say: { en: 'Her ice cream fell down. She feels sad.', hi: 'उसकी आइसक्रीम गिर गई। वह उदास है।' },
  },
  {
    act: 'angry', word: 'ANGRY', hindi: 'गुस्सा', color: '#c92a1c', long: 19500,
    say: { en: 'The ball knocked down her tower. She feels angry!', hi: 'गेंद ने उसका टावर गिरा दिया। उसे गुस्सा आया!' },
  },
  {
    act: 'scared', word: 'SCARED', hindi: 'डर', color: '#6b35b5', long: 20000,
    say: { en: 'Thunder and lightning! She feels scared.', hi: 'बादल गरजे, बिजली चमकी! वह डर गई।' },
  },
  {
    act: 'surprised', word: 'SURPRISED', hindi: 'हैरान', color: '#077a5b', long: 19500,
    say: { en: 'A toy jumped out of the box! She feels surprised!', hi: 'डिब्बे से एक खिलौना उछला! वह हैरान है!' },
  },
  {
    act: 'sleepy', word: 'SLEEPY', hindi: 'नींद', color: '#33479f', long: 20500,
    say: { en: 'It is bedtime. She feels sleepy.', hi: 'सोने का समय हो गया। उसे नींद आ रही है।' },
  },
  {
    act: 'ask', long: 26000,
    say: {
      en: 'How do you feel today? Happy, sad, angry, scared, surprised or sleepy?',
      hi: 'आज तुम कैसा महसूस कर रहे हो? खुश, उदास, गुस्सा, डर, हैरान या नींद?',
    },
  },
];

/**
 * When the words each step goes by are said, in seconds from the start of the
 * step, read off the loudness of each clip. The last of a row is the feeling's
 * own word (step 8: the six names).
 *   1 feelings · 2 gift, happy · 3 fell, sad · 4 the ball, knocked, angry
 *   5 thunder, lightning, scared · 6 jumped, surprised · 7 bedtime, sleepy
 */
const CUES = {
  en: [[2.95], [0.95, 2.5], [1.45, 2.9], [0.3, 0.95, 2.8], [0.3, 0.95, 2.35], [0.8, 2.75], [0.7, 2.45], [1.8, 2.25, 2.75, 3.1, 3.85, 4.6]],
  hi: [[2.6], [0.65, 1.7], [1.5, 2.55], [0.3, 1.45, 2.9], [0.3, 1.4, 2.85], [1.2, 2.4], [0.5, 2.4], [2.75, 3.75, 4.4, 5.15, 5.65, 6.4]],
  mr: [[2.6], [0.75, 2.35], [1.3, 2.55], [0.3, 1.6, 3.0], [0.3, 2.0, 2.85], [1.35, 3.75], [0.6, 2.55], [2.35, 3.35, 4.75, 5.85, 6.95, 7.5]],
  or: [[2.75], [0.85, 2.85], [1.4, 2.9], [0.3, 1.4, 3.0], [0.3, 1.9, 3.5], [1.55, 3.55], [0.6, 2.7], [2.7, 3.25, 4.05, 4.4, 5.2, 6.2]],
};
/** How long each clip is, in seconds: the child's turn begins after it. */
const CLIPS = {
  en: [4.23, 3.66, 4.0, 4.13, 3.42, 4.05, 3.74, 5.9], hi: [4.52, 2.43, 3.47, 3.89, 3.68, 3.45, 3.5, 7.31],
  mr: [4.13, 3.5, 3.66, 4.13, 3.68, 4.81, 3.97, 8.52], or: [4.94, 3.84, 4.31, 4.18, 4.78, 5.38, 3.89, 7.18],
};
/** What the moments of a row are called in the play. */
const MOMENTS = { hello: ['word'], happy: ['gift', 'feel'], sad: ['fell', 'feel'], angry: ['ball', 'knocked', 'feel'], scared: ['thunder', 'lightning', 'feel'], surprised: ['jumped', 'feel'], sleepy: ['bed', 'feel'], ask: [] };
const moments = (act, lang, i) => {
  const row = CUES[lang][i], T = Object.fromEntries(MOMENTS[act].map((name, k) => [name, row[k]]));
  if (act === 'ask') T.names = row;
  T.word ??= T.feel ?? 0;
  // The feeling is on her face for two seconds before anybody is asked about it.
  T.yours = Math.round(Math.max(CLIPS[lang][i] + 0.35, (T.feel ?? 0) + 2.1) * 100) / 100;
  return T;
};

/* -------------------------------------------------------- the game -- */

const LANGS = ['en', 'hi', 'mr', 'or'];
/** Every written sentence of the game: en, hi, mr, or. */
const GAME = {
  first: ['Look at her face. How does she feel?', 'उसका चेहरा देखो। वह कैसा महसूस कर रही है?', 'तिचा चेहरा बघ. तिला कसं वाटतंय?', 'ତା\'ର ମୁହଁ ଦେଖ। ତାକୁ କେମିତି ଲାଗୁଛି?'],
  ask: ['How does she feel?', 'वह कैसा महसूस कर रही है?', 'तिला कसं वाटतंय?', 'ତାକୁ କେମିତି ଲାଗୁଛି?'],
  wrong: ['Look at her face again.', 'उसका चेहरा फिर से देखो।', 'तिचा चेहरा पुन्हा बघ.', 'ତା\'ର ମୁହଁ ପୁଣି ଦେଖ।'],
  you: ['How do YOU feel today?', 'आज तुम कैसा महसूस कर रहे हो?', 'आज तुला कसं वाटतंय?', 'ଆଜି ତୁମକୁ କେମିତି ଲାଗୁଛି?'],
  end: ['All feelings are okay!', 'हर भावना ठीक है!', 'सगळ्या भावना ठीक आहेत!', 'ସବୁ ଭାବନା ଠିକ୍ ଅଛି!'],
  /** The word on each card, in the order of the steps. */
  names: [
    ['Happy', 'खुश', 'आनंदी', 'ଖୁସି'], ['Sad', 'उदास', 'दुःखी', 'ଦୁଃଖୀ'], ['Angry', 'गुस्सा', 'राग', 'ରାଗ'],
    ['Scared', 'डर', 'घाबरली', 'ଡର'], ['Surprised', 'हैरान', 'चकित', 'ଆଶ୍ଚର୍ଯ୍ୟ'], ['Sleepy', 'नींद', 'झोप', 'ନିଦ'],
  ],
  /** What helps, or what we do with it. */
  helps: [
    ['We share our joy!', 'हम खुशी बाँटते हैं!', 'आपण आनंद वाटतो!', 'ଆମେ ଖୁସି ବାଣ୍ଟୁ!'],
    ['A hug helps when we are sad.', 'उदास हों, तो गले लगने से अच्छा लगता है।', 'मिठी मारली की बरं वाटतं.', 'ଦୁଃଖ ହେଲେ କୁଣ୍ଢାଇଲେ ଭଲ ଲାଗେ।'],
    ['Take a deep breath. In... and out.', 'गहरी साँस लो। अंदर... और बाहर।', 'खोल श्वास घे. आत... आणि बाहेर.', 'ଲମ୍ବା ନିଶ୍ୱାସ ନିଅ। ଭିତରକୁ... ଆଉ ବାହାରକୁ।'],
    ['Hold a hand. You are safe.', 'हाथ पकड़ो। तुम सुरक्षित हो।', 'हात धर. तू सुरक्षित आहेस.', 'ହାତ ଧର। ତୁମେ ସୁରକ୍ଷିତ।'],
    ['Surprises can be fun!', 'अचानक कुछ हो, तो मज़ा भी आता है!', 'अचानक काही झालं की मजा पण येते!', 'ହଠାତ୍ କିଛି ହେଲେ ମଜା ବି ଲାଗେ!'],
    ['Time to rest. Good night!', 'अब आराम करो। शुभ रात्रि!', 'आता आराम कर. शुभ रात्री!', 'ଏବେ ଆରାମ କର। ଶୁଭ ରାତ୍ରି!'],
  ],
  /** Her answer in the last step: every feeling is right. */
  mine: [
    ['You feel happy today! Me too!', 'आज तुम खुश हो! मैं भी!', 'आज तू आनंदी आहेस! मी पण!', 'ଆଜି ତୁମେ ଖୁସି! ମୁଁ ବି!'],
    ['It is okay to feel sad. I am here with you.', 'उदास होना ठीक है। मैं तुम्हारे साथ हूँ।', 'दुःखी वाटलं तरी चालतं. मी तुझ्यासोबत आहे.', 'ଦୁଃଖ ଲାଗିଲେ କିଛି ନୁହେଁ। ମୁଁ ତୁମ ସାଙ୍ଗରେ ଅଛି।'],
    ['It is okay to feel angry. Let us breathe slowly.', 'गुस्सा आना ठीक है। चलो, धीरे-धीरे साँस लें।', 'राग आला तरी चालतं. चल, हळूहळू श्वास घेऊया.', 'ରାଗ ଲାଗିଲେ କିଛି ନୁହେଁ। ଆସ, ଧୀରେ ଧୀରେ ନିଶ୍ୱାସ ନେବା।'],
    ['It is okay to feel scared. Hold my hand.', 'डर लगना ठीक है। मेरा हाथ पकड़ो।', 'भीती वाटली तरी चालतं. माझा हात धर.', 'ଡର ଲାଗିଲେ କିଛି ନୁହେଁ। ମୋ ହାତ ଧର।'],
    ['You feel surprised! Wow!', 'तुम हैरान हो! वाह!', 'तू चकित आहेस! वा!', 'ତୁମେ ଆଶ୍ଚର୍ଯ୍ୟ! ବାଃ!'],
    ['You feel sleepy. Let us rest a little.', 'तुम्हें नींद आ रही है। चलो, थोड़ा आराम करें।', 'तुला झोप येतेय. चल, थोडा आराम करूया.', 'ତୁମକୁ ନିଦ ଲାଗୁଛି। ଆସ, ଟିକେ ଆରାମ କରିବା।'],
  ],
};
/** The three cards of each scene, left to right, by their number in `names`; the right one stands in another place each time. */
const CARDS = { happy: [1, 0, 2], sad: [0, 4, 1], angry: [2, 0, 5], scared: [4, 3, 0], surprised: [5, 1, 4], sleepy: [5, 2, 0] };
const ORDER = Object.keys(CARDS);

/** The last sentence of a line: "She feels happy!" */
const last = (text) => text.trim().match(/[^.!?।]+[.!?।]+\s*$/)[0].trim();
function game(act, script) {
  const i = ORDER.indexOf(act), said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l, lang)]));
  if (act === 'hello') return said((l) => ({ ask: GAME.first[l] }));
  if (act === 'ask') return said((l) => ({ ask: GAME.you[l], end: GAME.end[l], mine: GAME.mine.map((m) => m[l]) }));
  return { right: CARDS[act].indexOf(i), cards: CARDS[act], ...said((l, lang) => ({ ask: GAME.ask[l], wrong: GAME.wrong[l], yes: last(script[lang] ?? script.en), help: GAME.helps[i][l], names: GAME.names.map((n) => n[l]) })) };
}

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The girl\'s home, for the feelings lesson. The veranda, the yard with its low places where the rain stands, the house across it, the hills, the sky and its clouds are all the play\'s own (app/src/builders/manghar-place.js, manghar-sky.js), because they change with the hour and the rain; ' +
    'the play also turns the colour and the strength of these lights through the day. WRITTEN BY tools/build/feelings.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Only for the light on things: the sky that is seen is the play\'s.' },
  sun: { position: '-4.8 2.9 4.8', color: '#ffbe78', intensity: 3, _comment: 'Over the child\'s left shoulder: every face is in the light, and each body throws a soft shadow back and to the right.' },
  light: { sky: '#d6e2f6', ground: '#d9b994', intensity: 0.5 },
  fog: { color: '#dfe6ee', near: 8, far: 60 },
  shadows: true,
  shadow: { extent: 5.0, mapSize: 2048, centre: '0.4 0.6 -4.2', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  // Trees outside the walls: what is inside them is the play's own.
  props: [[-9.6, -13.5, 40, 1], [10.4, -14.5, 160, 1.1], [-15.5, -19, 250, 1.25], [17, -8, 300, 1.15]].map(([x, z, turn, size]) => ({
    model: 'realmangotreefar', position: `${x} 0 ${z}`, rotation: `0 ${turn} 0`, scale: `${size} ${size} ${size}`, contact: false, castShadow: false,
  })).concat({ model: 'realbananaplant', position: '7.4 0 -9.4', rotation: '0 80 0', scale: '1 1 1', contact: false, castShadow: false }),
};

/* ------------------------------------------------------ the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const s of STEPS) step(s.say, s.long, { show: [PLAY] });

const plan = { steps: STEPS.map(({ act, word, hindi, color }, i) => ({ act, word, hindi, color, length: steps[i].duration, at: Object.fromEntries(LANGS.map((lang) => [lang, moments(act, lang, i)])), game: game(act, steps[i].script) })) };
const objects = [{ id: PLAY, build: 'manghar', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Feelings, as one day of one girl at her home (app/stages/manrang.json, app/src/builders/manghar.js): an open veranda, a paved yard, the house across it, hills and sky. As the voice says it something happens to her, and her face and her whole body feel it while the set comes gently nearer. ' +
    '"Hello kids!": she walks in, waves, and shows three faces. Happy: her grandfather gives her a gift and she jumps with it. Sad: the scoop slides off her cone and falls, two tears; her mother hugs her. ' +
    'Angry: a ball knocks down her tower, arms crossed, a stamp; then a deep breath, the friend says sorry, and the tower goes up again. Scared: thunder and lightning far away and soft, and rain; she holds her teddy, and her mother\'s hand; she stays dry under the roof. ' +
    'Surprised: a rabbit on a spring jumps out of a box; then she runs out into the washed yard, where puddles mirror the sky, the house and her. Sleepy: dusk and a lamp, a yawn, a rubbed eye; she is tucked into bed under the first stars. ' +
    'THE GAME: after each of the scenes 2 to 7 a bubble asks "How does she feel?" and three cards rise, each with her own face and the word (look at one, point at it or tap it). A card that does not fit sinks and the set comes nearer: "Look at her face again." The right one brings sparkles and a balloon of that colour, which joins the bunch on the veranda\'s post, and a line that says what helps. If nobody chooses, the right card lights by itself. These texts are written, not spoken. ' +
    'Last, "How do YOU feel today?": the six balloons float round her, each lights as it is named, and the child may choose any: every feeling is right. ' +
    'Each act and each word comes at the second it is said, in each of the four languages (CUES). ' +
    'Words, texts, times and the place come from tools/build/feelings.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
