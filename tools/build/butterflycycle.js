#!/usr/bin/env node
/**
 * Lay "How a butterfly grows" out: one milkweed bush by a garden pond, seen as a macro lens sees it, and one small life on it.
 *
 *   node tools/build/butterflycycle.js     writes app/stages/madar.json and app/lessons/evs-ukg-butterfly-life-cycle.json
 *
 * The world is calm, green and out of focus; the one small living thing is near, large and sharp. When something happens the bush comes near and grows (the
 * child's view never moves), and afterwards it goes back. A girl of five lies in the grass with a magnifying glass and watches with the children.
 *
 * What is said, its recordings and how long each step is are the lesson's own: they are read out of the lesson file as it stands and written back. When a
 * word is said, in each language, stands in tools/build/butterfly-times.json; every act goes by that. The word of a step is large in English with the Hindi
 * small under it, always at the same place.
 *
 * The play: app/src/builders/madar.js and its helpers. The pictures: tools/build/madar-pictures.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-ukg-butterfly-life-cycle', STAGE = 'madar';
/** No step is ever shorter than this (milliseconds). */
const LEAST = [10000, 11700, 11000, 11000, 9500, 13500, 11500, 10000, 11000, 14000, 10000];
const TIMES = JSON.parse(await fs.readFile(new URL('./butterfly-times.json', import.meta.url), 'utf8'));
const LIFE = ['LIFE CYCLE', 'जीवन चक्र'], EGG = ['EGG', 'अंडा'], CAT = ['CATERPILLAR', 'इल्ली'], PUPA = ['PUPA', 'प्यूपा'], FLY = ['BUTTERFLY', 'तितली'];
/** The steps: what is done, the word that stands there, and how its English begins (so that the two still agree). */
const STEPS = [
  { act: 'hello', word: LIFE, says: 'Hello kids!' }, { act: 'lays', word: EGG, says: 'A butterfly lays' }, { act: 'hatches', word: CAT, says: 'Look! The egg' }, { act: 'eats', word: CAT, says: 'The caterpillar is very' },
  { act: 'grows', word: CAT, says: 'It eats so much' }, { act: 'hangs', word: PUPA, says: 'Now the caterpillar' }, { act: 'changes', word: PUPA, says: 'Inside the pupa' }, { act: 'opens', word: FLY, says: 'The pupa opens' },
  { act: 'flies', word: FLY, says: 'The butterfly dries' }, { act: 'round', word: LIFE, says: 'Egg, caterpillar' }, { act: 'bye', word: FLY, says: 'Well done' },
];

/** The game: after five steps one small thing is asked, after the ring two. Every sentence is written on the screen, never spoken. The order of PARTS is that of the pictures (tools/build/madar-cards.js). */
const LANGS = ['en', 'hi', 'mr', 'or'], PARTS = ['egg', 'flower', 'stone', 'leaf', 'bread', 'fish', 'pupa', 'fruit', 'butterfly', 'bird', 'frog', 'caterpillar'];
const NAMES = {
  en: ['Egg', 'Flower', 'Stone', 'Leaf', 'Bread', 'Fish', 'Pupa', 'Fruit', 'Butterfly', 'Bird', 'Frog', 'Caterpillar'], hi: ['अंडा', 'फूल', 'पत्थर', 'पत्ता', 'ब्रेड', 'मछली', 'प्यूपा', 'फल', 'तितली', 'चिड़िया', 'मेंढक', 'इल्ली'],
  mr: ['अंडे', 'फूल', 'दगड', 'पान', 'ब्रेड', 'मासा', 'प्युपा', 'फळ', 'फुलपाखरू', 'पक्षी', 'बेडूक', 'अळी'], or: ['ଅଣ୍ଡା', 'ଫୁଲ', 'ପଥର', 'ପତ୍ର', 'ପାଉଁରୁଟି', 'ମାଛ', 'ପ୍ୟୁପା', 'ଫଳ', 'ପ୍ରଜାପତି', 'ଚଢ଼େଇ', 'ବେଙ୍ଗ', 'ଶୁଆପୋକ'],
};
const WRONG = { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' };
const GAME = {
  lays: [{ cards: ['egg', 'flower', 'stone'], right: 0, ask: ['What does she lay?', 'तितली क्या देती है?', 'फुलपाखरू काय घालते?', 'ପ୍ରଜାପତି କ\'ଣ ଦିଏ?'], yes: ['Yes! An egg!', 'हाँ! अंडा!', 'हो! अंडे!', 'ହଁ! ଅଣ୍ଡା!'] }],
  eats: [{ cards: ['bread', 'leaf', 'fish'], right: 1, ask: ['What does it eat?', 'इल्ली क्या खाती है?', 'अळी काय खाते?', 'ଶୁଆପୋକ କ\'ଣ ଖାଏ?'], yes: ['Yes! A leaf!', 'हाँ! पत्ता!', 'हो! पान!', 'ହଁ! ପତ୍ର!'] }],
  hangs: [{ cards: ['egg', 'fruit', 'pupa'], right: 2, ask: ['What is this?', 'यह क्या है?', 'हे काय आहे?', 'ଏହା କ\'ଣ?'], yes: ['Yes! A pupa!', 'हाँ! प्यूपा!', 'हो! प्युपा!', 'ହଁ! ପ୍ୟୁପା!'] }],
  opens: [{ cards: ['bird', 'butterfly', 'frog'], right: 1, ask: ['Who comes out?', 'कौन बाहर आता है?', 'कोण बाहेर येते?', 'କିଏ ବାହାରି ଆସେ?'], yes: ['Yes! A butterfly!', 'हाँ! तितली!', 'हो! फुलपाखरू!', 'ହଁ! ପ୍ରଜାପତି!'] }],
  round: [{ cards: ['caterpillar', 'butterfly', 'pupa'], right: 0, ask: ['What comes after the egg?', 'अंडे के बाद क्या आता है?', 'अंड्यानंतर काय येते?', 'ଅଣ୍ଡା ପରେ କ\'ଣ ଆସେ?'], yes: ['Yes! A caterpillar!', 'हाँ! इल्ली!', 'हो! अळी!', 'ହଁ! ଶୁଆପୋକ!'] }, { cards: ['egg', 'caterpillar', 'butterfly'], right: 2, ask: ['What comes after the pupa?', 'प्यूपा के बाद क्या आता है?', 'प्युपानंतर काय येते?', 'ପ୍ୟୁପା ପରେ କ\'ଣ ଆସେ?'], yes: ['Yes! A butterfly!', 'हाँ! तितली!', 'हो! फुलपाखरू!', 'ହଁ! ପ୍ରଜାପତି!'] }],
};
/** The longest recording of each step (seconds), the breath after it, and how long one question lasts (the cards rise, a child chooses, one is glad). */
const CLIP = [8.7, 6.8, 5.8, 6.2, 4.4, 9.6, 6.1, 4.8, 5.3, 12.3, 6.6], BREATH = 1.2, PLAY = 11.25;
let asked = 0;
/** The questions of a step: from when each is there, and how long after that the cards may come. */
const gamesOf = (act, i) => (GAME[act] ?? []).map((g, q) => { const first = Math.max(CLIP[i] + BREATH, LEAST[i] / 1000 - 1), from = q ? first + PLAY : 0; return { from, yours: q ? 0.2 : first, which: asked++, game: { cards: g.cards.map((n) => PARTS.indexOf(n)), right: g.right, ...Object.fromEntries(LANGS.map((l, k) => [l, { ask: g.ask[k].replaceAll(' ', '\u00a0'), yes: g.yes[k], wrong: WRONG[l], names: NAMES[l] }])) } }; });

const stage = {
  id: STAGE,
  _comment: 'A milkweed bush by a garden pond, seen as a macro lens sees it: all far off is soft and calm. For the life of a butterfly. All that is seen is the lesson\'s own (app/src/builders/madar.js and its helpers). WRITTEN BY tools/build/butterflycycle.js: change the place there, not here.',
  sky: { hdri: 'madar.jpg', intensity: 0.55, _comment: 'The same meadow, for the soft light from it and for the shine in eyes and dew; what is seen of it is the play\'s own picture.' },
  sun: { position: '-3.2 4.6 1.2', color: '#ffe0b4', intensity: 2.9, _comment: 'Low, from the left before the leaf; the play moves it with the hours of the day.' },
  light: { sky: '#cfdcea', ground: '#8e9c60', intensity: 0.72 },
  fog: { color: '#a9b48a', near: 30, far: 90 },
  shadows: true,
  shadow: { extent: 2.6, mapSize: 2048, centre: '0.2 1.1 -2.4', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8')); if (old.steps.length !== STEPS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${STEPS.length} here`);
const games = STEPS.map(({ act }, i) => gamesOf(act, i)), long = LEAST.map((least, i) => Math.max(least, games[i].length ? Math.ceil((games[i].at(-1).from + games[i].at(-1).yours + PLAY) * 10) * 100 : 0));
const plan = { steps: STEPS.map(({ act, word: [word, hindi] }, i) => ({ act, word, hindi, length: long[i] / 1000, acts: LEAST[i] / 1000, ...(games[i].length ? { games: games[i] } : {}), at: TIMES[`s${String(i + 1).padStart(2, '0')}`] })) };
const play = { id: 'butterflyPlay', build: 'madar', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const steps = old.steps.map((was, i) => { if (!was.script.en.startsWith(STEPS[i].says)) throw new Error(`${LESSON} step ${i + 1} says "${was.script.en}", not "${STEPS[i].says}…"`); return { duration: long[i], script: was.script, audio: was.audio, show: [play.id] }; });
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('evs-ukg-butterfly-life-cycle'),
  notes:
    'The life of a butterfly on one milkweed bush by a garden pond, seen as in a nature film: the world soft and calm, the one small living thing near, large and sharp (sheet topic UKG EVS "Life cycle of a butterfly"). When something happens the bush comes near and grows, and goes back after it; the view of the child never moves. A girl of five lies in the grass with a magnifying glass and watches. ' +
    'A plain tiger flies in and lands (LIFE CYCLE); she bends her tail to the leaf and leaves one ribbed pearl of an egg (EGG); its top grows dark, a hole is gnawed, and a tiny pale caterpillar climbs out and eats its shell (CATERPILLAR); striped now, it bites clean rounds out of the edge of the leaf and grows, and the leaf really gets smaller; ' +
    'it hangs from the twig like a J and a green case with a line of gold closes round it (PUPA); the case turns clear and the folded wings are seen in it; it opens, the butterfly climbs out with small wet wings (BUTTERFLY), they fill, and she flies off with four strokes and a glide; the four stand on a ring of leaves, a light goes round and the ring turns (LIFE CYCLE); the butterfly sits on the finger of the girl and flies on. ' +
    'After steps 2, 4, 6, 8 and 10 three cards ask a small question, written and never spoken; each right answer opens a flower of the bush; nobody has to play, the right card lights by itself. ' +
    'The voice says pupa, not cocoon, and so do the words. Everything is drawn and played by app/src/builders/madar.js and its helpers; words, layout and times come from tools/build/butterflycycle.js and tools/build/butterfly-times.json: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
