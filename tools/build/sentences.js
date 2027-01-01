#!/usr/bin/env node
/**
 * "Simple sentences": six sentences in stone that come true when their full stop has dropped in.
 *
 *   node tools/build/sentences.js    writes app/stages/baoli.json and app/lessons/eng-ukg-simple-sentences.json
 *
 * The place is an old step well in the desert, one day from the first sun to the gold of the evening (app/src/builders/baoli.js and its helpers). Over the terrace
 * stands a gate; on its beam the words of the sentence stand up, one by one, each as it is SPOKEN: thick letters of pale stone, the capital of gold. Then a round
 * red stone falls into its place, the full stop, and now the sentence comes true:
 *
 *   1 hello   two friends wave; "We play ball" stands up, a few words that tell one whole thing      2 The cat sits.     along the low wall, close to the child
 *   3 the capital T and the red stop stand alone and big; the cat pats the stone                     4 I see a bird.     a parakeet comes down, the girl sees it
 *   5 The boy runs.     seen from the side, left to right                                            6 The sun is hot.   it comes up over the well
 *   7 We play ball.     three friends, the ball bounces to the right                                 8 The camel walks.  both legs of a side together
 *   9 all of them in the evening; the capital rings, the stop hops
 *
 * After the second reading the red stone lies on the low wall and waits: the child ends the sentence. Untouched it goes back by itself.
 *
 * WHEN each word is said, in each language, stands in tools/build/sentences-times.json and nowhere else. What is said is written HERE in English and Hindi; Marathi
 * and Odia come from raw/translations/. The voice was recorded for these lines: they are kept word for word, and no step may be shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';

const LESSON = 'eng-ukg-simple-sentences', STAGE = 'baoli', TIMES = JSON.parse(await fs.readFile(new URL('./sentences-times.json', import.meta.url), 'utf8'));

/** The six sentences, word by word; the full stop is a stone of its own. */
const LINES = [['The', 'cat', 'sits'], ['I', 'see', 'a', 'bird'], ['The', 'boy', 'runs'], ['The', 'sun', 'is', 'hot'], ['We', 'play', 'ball'], ['The', 'camel', 'walks']];

/** What plays, how long the step is, the least it may be (seconds), which of the lines stands on the beam, what is said. */
const STEPS = [
  { act: 'hello', long: 12, least: 12, line: 4, say: { en: 'Hello kids! A sentence is a few words that tell us one whole thing. Let us read some!', hi: 'नमस्ते बच्चो! कुछ शब्द मिलकर एक पूरी बात बताते हैं — उसे वाक्य कहते हैं। चलो कुछ वाक्य पढ़ें!', } },
  { act: 'cat', long: 12, least: 9.5, line: 0, say: { en: 'The cat sits. Read it with me: the cat sits.', hi: 'The cat sits. — बिल्ली बैठी है।' } },
  { act: 'rules', long: 10, least: 10, line: 0, say: { en: 'Look! A sentence begins with a capital letter, and it ends with a full stop.', hi: 'देखो! वाक्य बड़े अक्षर से शुरू होता है, और पूर्ण विराम पर ख़त्म होता है।', } },
  { act: 'bird', long: 22.5, least: 9.5, line: 1, say: { en: 'I see a bird. Read it with me: I see a bird.', hi: 'I see A bird. — मुझे एक चिड़िया दिखती है।' } },
  { act: 'boy', long: 25, least: 9.5, line: 2, say: { en: 'The boy runs. Read it with me: the boy runs.', hi: 'The boy runs. — लड़का दौड़ता है।' } },
  { act: 'sun', long: 23, least: 9.5, line: 3, say: { en: 'The sun is hot. Read it with me: the sun is hot.', hi: 'The sun is hot. — सूरज गरम है।' } },
  { act: 'ball', long: 25, least: 9.5, line: 4, say: { en: 'We play ball. Read it with me: we play ball.', hi: 'We play ball. — हम गेंद खेलते हैं।' } },
  { act: 'camel', long: 23.5, least: 12, line: 5, say: { en: 'The camel walks. Read it with me: the camel walks.', hi: 'The camel walks. — ऊँट चलता है।' } },
  { act: 'all', long: 11, least: 8, line: 0, say: { en: 'Capital letter at the start, full stop at the end. Well done, kids!', hi: 'शुरू में बड़ा अक्षर, अंत में पूर्ण विराम। शाबाश बच्चो!', } },
];

/**
 * The small question after each sentence, from what was just read. WRITTEN on the page, never spoken. `cards`: three words in the letters of the print, or three pictures
 * (app/assets/textures/baoli_cards.webp, from left to right); `right`: which one fits; `hide`: what lies down on the beam until it is answered; `x`: where the middle card stands; `rows`: how many lines the question may take.
 */
const GAMES = {
  bird: { right: 1, x: 0.10, hide: [3], cards: ['ball', 'bird', 'cat'], text: {
    en: { ask: 'Which word is missing?', yes: 'Yes! I see a bird.', wrong: 'Look again. What does the girl see?' }, hi: { ask: 'कौन-सा शब्द छूट गया है?', yes: 'हाँ! I see a bird.', wrong: 'फिर देखो। लड़की क्या देख रही है?' },
    mr: { ask: 'कोणता शब्द राहिला आहे?', yes: 'हो! I see a bird.', wrong: 'पुन्हा पाहा. मुलगी काय पाहते आहे?' }, or: { ask: 'କେଉଁ ଶବ୍ଦଟି ନାହିଁ?', yes: 'ହଁ! I see a bird.', wrong: 'ଆଉ ଥରେ ଦେଖ। ଝିଅଟି କ’ଣ ଦେଖୁଛି?' } } },
  boy: { right: 2, x: 0.34, kind: 'pictures', cards: ['cat', 'sun', 'boy'], text: {
    en: { ask: 'Which picture goes with the sentence?', yes: 'Yes! The boy runs.', wrong: 'Read it again. Who runs?' }, hi: { ask: 'इस वाक्य का चित्र कौन-सा है?', yes: 'हाँ! The boy runs.', wrong: 'फिर पढ़ो। कौन दौड़ता है?' },
    mr: { ask: 'या वाक्याचे चित्र कोणते?', yes: 'हो! The boy runs.', wrong: 'पुन्हा वाचा. कोण धावतो?' }, or: { ask: 'ଏହି ବାକ୍ୟର ଚିତ୍ର କେଉଁଟି?', yes: 'ହଁ! The boy runs.', wrong: 'ଆଉ ଥରେ ପଢ। କିଏ ଦୌଡ଼େ?' } } },
  sun: { right: 2, x: -0.19, hide: 'stop', cards: ['sun', 'is', 'hot'], text: {
    en: { ask: 'After which word does the full stop go?', yes: 'Yes! The full stop goes at the end.', wrong: 'Look for the last word.' }, hi: { ask: 'पूर्ण विराम किस शब्द के बाद आएगा?', yes: 'हाँ! पूर्ण विराम अंत में आता है।', wrong: 'आख़िरी शब्द ढूँढो।' },
    mr: { ask: 'पूर्णविराम कोणत्या शब्दानंतर येईल?', yes: 'हो! पूर्णविराम शेवटी येतो.', wrong: 'शेवटचा शब्द शोधा.' }, or: { ask: 'ପୂର୍ଣ୍ଣଚ୍ଛେଦ କେଉଁ ଶବ୍ଦ ପରେ ଆସିବ?', yes: 'ହଁ! ପୂର୍ଣ୍ଣଚ୍ଛେଦ ଶେଷରେ ଆସେ।', wrong: 'ଶେଷ ଶବ୍ଦଟି ଖୋଜ।' } } },
  ball: { right: 0, x: 0, rows: 1, hide: 'cap', cards: ['W', 'e', 'b'], text: {
    en: { ask: 'Which is the capital letter?', yes: 'Yes! W is a capital letter.', wrong: 'Look at the start of the sentence.' }, hi: { ask: 'बड़ा अक्षर कौन-सा है?', yes: 'हाँ! W बड़ा अक्षर है।', wrong: 'वाक्य की शुरुआत देखो।' },
    mr: { ask: 'मोठे अक्षर कोणते?', yes: 'हो! W हे मोठे अक्षर आहे.', wrong: 'वाक्याची सुरुवात पाहा.' }, or: { ask: 'ବଡ଼ ଅକ୍ଷର କେଉଁଟି?', yes: 'ହଁ! W ବଡ଼ ଅକ୍ଷର।', wrong: 'ବାକ୍ୟର ଆରମ୍ଭ ଦେଖ।' } } },
  camel: { right: 0, x: -0.66, hide: [1], cards: ['camel', 'boy', 'sun'], text: {
    en: { ask: 'Which word comes next?', yes: 'Yes! The camel walks.', wrong: 'Look again. Who walks?' }, hi: { ask: 'आगे कौन-सा शब्द आएगा?', yes: 'हाँ! The camel walks.', wrong: 'फिर देखो। कौन चल रहा है?' },
    mr: { ask: 'पुढे कोणता शब्द येईल?', yes: 'हो! The camel walks.', wrong: 'पुन्हा पाहा. कोण चालते आहे?' }, or: { ask: 'ଆଗକୁ କେଉଁ ଶବ୍ଦ ଆସିବ?', yes: 'ହଁ! The camel walks.', wrong: 'ଆଉ ଥରେ ଦେଖ। କିଏ ଚାଲୁଛି?' } } },
};
const gameOf = (act) => { const g = GAMES[act]; if (!g) return {}; const { text, ...rest } = g; return { game: { ...rest, ...text } }; };

const stage = {
  id: STAGE,
  _comment: 'A step well in the desert, one day long, for "Simple sentences". Stone, water, air and everybody in it are the play\'s own (app/src/builders/baoli.js and its helpers), and the sun goes round with the steps (baoli-aasman.js). WRITTEN BY tools/build/sentences.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in eyes and on the gold: the sky that is seen is the play\'s.' },
  sun: { position: '-11 6 6', color: '#ffd29a', intensity: 2.8 },
  light: { sky: '#b9c8ea', ground: '#b98a5c', intensity: 0.7 },
  shadows: true,
  shadow: { extent: 4.4, mapSize: 2048, centre: '0 0.9 -2.9', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null')), { steps, add } = stepsFor(LESSON, await loadTables(), null);
const plan = { lines: LINES, steps: STEPS.map(({ act, long, line }, i) => ({ number: i + 1, act, length: long, line, words: LINES[line], at: TIMES[act], ...gameOf(act) })) };
const play = { id: 'vakyaPlay', build: 'baoli', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
for (const { say, long } of STEPS) add(say, Math.round(long * 1000), { show: [play.id] });

if (old && old.steps.length !== steps.length) throw new Error(`${steps.length} steps, where the voice has ${old.steps.length}`);
for (const [i, s] of steps.entries()) { const was = old?.steps[i]; if (was && (JSON.stringify(was.script) !== JSON.stringify(s.script) || was.audio !== s.audio)) throw new Error(`step ${i + 1} does not say what its clip says`); if (s.duration < STEPS[i].least * 1000) throw new Error(`step ${i + 1} is shorter than it was`); }

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('eng-ukg-simple-sentences'),
  notes:
    'UKG English "Simple sentences", in an old step well in the desert, one day from morning to evening (app/stages/baoli.json, app/src/builders/baoli.js). On the beam of a gate the words of a sentence stand up one by one, each as it is spoken: thick stone letters in the forms children learn, the capital of gold. ' +
    'Then a round red stone drops in, the full stop, and only then the sentence comes true: the cat sits, a bird comes, the boy runs, the sun is hot, three friends play ball, the camel walks. Step 3 shows the capital and the stop alone and big. ' +
    'After the second reading the red stone lies on the low wall and waits for a touch; it goes back by itself. ' +
    'When each word is said, in each language: tools/build/sentences-times.json. Words, times and layout come from tools/build/sentences.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
