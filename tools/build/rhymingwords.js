#!/usr/bin/env node
/**
 * Lay out "Rhyming words" as a little theatre on a river bank, and write its place.
 *
 *   node tools/build/rhymingwords.js     writes app/stages/tukbandi.json and app/lessons/eng-ukg-rhyming-words.json
 *
 * Six short comedies, one for each pair of words; the two words stand one under the other so that their equal ends make one column, and at "rhyme" both ends
 * light and ring. When each word is spoken, in each of the four languages, stands in tools/build/tukbandi-times.json. The play is app/src/builders/tukbandi.js
 * with its helpers. (The page before this one was app/stages/tukrail.json with app/src/builders/rhymetrain.js; those files are kept.)
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi and Odia come from raw/translations/. They are what the lesson has always said, so
 * the clips are the old ones. A clip is named after its step, so adding or moving a step means recording again from that step on. No step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-ukg-rhyming-words', STAGE = 'tukbandi', LANGS = ['en', 'hi', 'mr', 'or'];
/** `kind`: what happens; `length`: seconds, never less than it was; `after`: how long the joke needs when the voice has ended; `play`: the same where a question follows; `cut`: how many letters come before the equal end. */
const STEPS = [
  { kind: 'hello', length: 10.5, pair: { a: 'cat', b: 'mat', cut: [1, 1] }, say: { en: 'Hello kids! Rhyming words sound the same at the end. Listen: cat, mat! Let\'s look!', hi: 'नमस्ते बच्चो! तुकांत शब्दों का आख़िरी हिस्सा एक जैसा सुनाई देता है। सुनो: कैट, मैट! चलो देखें!' } },
  { kind: 'cat', length: 11.5, play: 5.2, pair: { a: 'cat', b: 'mat', cut: [1, 1] }, noise: 'cat.mp3', say: { en: 'A cat on a mat. Cat, mat! Cat and mat rhyme.', hi: 'कैट यानी बिल्ली, मैट यानी चटाई। कैट, मैट! कैट और मैट की तुक मिलती है।' } },
  { kind: 'frog', length: 12, play: 5.2, pair: { a: 'frog', b: 'log', cut: [2, 1] }, noise: 'frog.mp3', say: { en: 'A frog on a log. Frog, log! Frog and log rhyme.', hi: 'फ्रॉग यानी मेंढक, लॉग यानी लकड़ी का लट्ठा। फ्रॉग, लॉग! फ्रॉग और लॉग की तुक मिलती है।' } },
  { kind: 'goat', length: 11.5, play: 5.6, pair: { a: 'goat', b: 'boat', cut: [1, 1] }, noise: 'goat.mp3', say: { en: 'A goat in a boat. Goat, boat! Goat and boat rhyme.', hi: 'गोट यानी बकरी, बोट यानी नाव। गोट, बोट! गोट और बोट की तुक मिलती है।' } },
  { kind: 'bee', length: 11.5, play: 5.2, pair: { a: 'bee', b: 'tree', cut: [1, 2] }, noise: 'bee.mp3', say: { en: 'A bee in a tree. Bee, tree! Bee and tree rhyme.', hi: 'बी यानी मधुमक्खी, ट्री यानी पेड़। बी, ट्री! बी और ट्री की तुक मिलती है।' } },
  { kind: 'mouse', length: 13, play: 6.4, pair: { a: 'mouse', b: 'house', cut: [1, 1] }, say: { en: 'A mouse in a house. Mouse, house! Mouse and house rhyme.', hi: 'माउस यानी चूहा, हाउस यानी घर। माउस, हाउस! माउस और हाउस की तुक मिलती है।' } },
  { kind: 'duck', length: 12, after: 8.8, pair: { a: 'duck', b: 'truck', cut: [1, 2] }, noise: 'duck.mp3', say: { en: 'A duck and a truck. Duck, truck! Duck and truck rhyme.', hi: 'डक यानी बत्तख, ट्रक यानी ट्रक। डक, ट्रक! डक और ट्रक की तुक मिलती है।' } },
  { kind: 'bye', length: 14.5, noise: 'trainhorn.mp3', say: { en: 'Cat, mat. Frog, log. Goat, boat. Bee, tree. Mouse, house. Duck, truck. Well done, kids!', hi: 'कैट, मैट। फ्रॉग, लॉग। गोट, बोट। बी, ट्री। माउस, हाउस। डक, ट्रक। शाबाश बच्चो!' } },
];
const TIMES = JSON.parse(await fs.readFile(new URL('./tukbandi-times.json', import.meta.url), 'utf8'));
/** The game: written, never spoken. Pictures: tools/build/tukbandi-cards.js, in this order. Only things of this lesson; the words on the cards are the English ones. */
const PIC = ['cat', 'mat', 'frog', 'log', 'goat', 'boat', 'bee', 'tree', 'mouse', 'house', 'duck', 'truck'];
const ASK = { cat: { cards: ['log', 'mat', 'tree'], right: 'mat' }, frog: { cards: ['boat', 'truck', 'log'], right: 'log' }, goat: { cards: ['boat', 'tree', 'duck'], right: 'boat' }, bee: { cards: ['house', 'cat', 'tree'], right: 'tree' }, mouse: { cards: ['log', 'house', 'boat'], right: 'house' } };
const SAID = { en: { ask: (w) => `What rhymes with ${w}?`, yes: (a, b) => `Yes! ${a}, ${b}!`, wrong: 'Listen once more!' }, hi: { ask: (w) => `${w} से किसकी तुक मिलती है?`, yes: (a, b) => `हाँ! ${a}, ${b}!`, wrong: 'फिर से सुनो!' }, mr: { ask: (w) => `${w} शी कशाचे यमक जुळते?`, yes: (a, b) => `हो! ${a}, ${b}!`, wrong: 'पुन्हा ऐक!' }, or: { ask: (w) => `${w} ସହ କାହାର ମିଳ ଅଛି?`, yes: (a, b) => `ହଁ! ${a}, ${b}!`, wrong: 'ଆଉଥରେ ଶୁଣ!' } };
const round = (v) => Math.round(v * 100) / 100, game = (kind, play) => { const a = ASK[kind]; if (!a) return {}; const up = (w) => w.toUpperCase(), names = Object.fromEntries(a.cards.map((c) => [PIC.indexOf(c), up(c)])); return { yours: Object.fromEntries(LANGS.map((l) => [l, round(TIMES[kind][l].e + play)])), game: { cards: a.cards.map((c) => PIC.indexOf(c)), right: a.cards.indexOf(a.right), ...Object.fromEntries(LANGS.map((l) => [l, { ask: SAID[l].ask(up(kind)), yes: SAID[l].yes(up(kind), up(a.right)), wrong: SAID[l].wrong, names }])) } }; };
/** With a question: the joke, time for the cards to come, more than four seconds to choose, and what follows the right card. */
const plan = { steps: STEPS.map(({ kind, length, after, play, pair, noise }) => { const g = game(kind, play), ends = LANGS.map((l) => TIMES[kind][l].e), long = g.yours ? Math.max(...Object.values(g.yours)) + 1.35 + 4.3 + 4.5 : after ? Math.max(...ends) + after : 0; return { kind, length: Math.max(length, Math.ceil(long * 10) / 10), ...(pair ? { pair } : {}), ...(noise ? { noise } : {}), ...g, say: TIMES[kind] }; }) };

const stage = {
  id: STAGE,
  _comment: 'The bank of a slow river: a meadow, water, a wood on the far side, and a little wooden theatre. Sky, land, water and everything in it are the play\'s own (app/src/builders/tukbandi.js and its helpers); the play also turns the colour, strength and direction of these lights and puts them back when it ends. WRITTEN BY tools/build/rhymingwords.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in eyes and on round things: the sky that is seen is the play\'s.' },
  sun: { position: '-7 6 5', color: '#ffdcae', intensity: 2.2, _comment: 'Turned by the play from hour to hour.' },
  light: { sky: '#cfe0f0', ground: '#7e8a52', intensity: 0.7 },
  fog: { color: '#dfe4e2', near: 400, far: 3000 },
  shadows: true, shadow: { extent: 5, mapSize: 2048, centre: '0 0.8 -2.5', contact: 0 },
  start: { position: '0 0.86 0', facing: 0 }, props: [],
};
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse).catch(() => null), { steps, add: step } = stepsFor(LESSON, await loadTables(), old), play = { id: 'tukbandiPlay', build: 'tukbandi', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach((s, i) => step(s.say, Math.round(plan.steps[i].length * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('eng-ukg-rhyming-words'), ...(old?.next ? { next: old.next } : {}),
  notes: 'Rhyming words, a little wooden theatre on a river bank. For each pair the red curtain opens on a short comedy in which the two things meet: the cat turns three times on the mat and falls asleep, and the mat rolls itself up round it; the frog runs on the turning log until it falls in; the goat eats the rope of its boat and drifts away; the bee wipes its feet before its hole in the tree and puts out the light; the mouse shuts its door and there is music; the duck stops a truck with one wing for her five children. A girl and a boy see it, join in and laugh. After each of the first five pairs three picture cards ask what rhymes; each has its own tone. At the end all six pairs stand along the bank, each acts once more at its words, and everybody bows. Over it the two words stand one under the other, their equal ends in one column and one colour; at "rhyme" both ends light, swing and ring with one tone.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
