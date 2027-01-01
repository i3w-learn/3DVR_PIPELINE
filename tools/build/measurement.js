#!/usr/bin/env node
/**
 * Write "Let us measure" (math-ukg-measurement) and its place: node tools/build/measurement.js writes app/stages/paimana.json and app/lessons/math-ukg-measurement.json.
 *
 * The lesson is one play, `paimana` (app/src/builders/paimana.js; paimana: a measure): a corner of a village market in the morning. A girl and her grandfather, the carpenter, measure what is there, and all
 * of it is true: five of her spans are the table, three of his are the same table, six of her feet are the mat, the plank is the ruler's hundred, four apples are the melon, four cups are the jug.
 *
 * What is said is what it always was, so every line keeps its clip. English and Hindi are here (`say`), Marathi and Odia come from raw/translations/. The second of every word that something happens at, in
 * each of the four languages, is in tools/build/measurement-times.json (measured on the clips). No step is ever shorter than it was (`least`).
 */

import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-ukg-measurement', STAGE = 'paimana', TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'measurement-times.json'), 'utf8'));

/** What is done, what is written, what is said, how long the step was at least (seconds). */
const STEPS = [
  {
    act: 'hello', word: 'MEASURE', hindi: 'नापना', least: 10.5,
    say: { en: 'Hello kids! Today we will measure things. How long is it? How heavy is it? How much does it hold?', hi: 'नमस्ते बच्चो! आज हम चीज़ें नापेंगे। यह कितना लंबा है? कितना भारी है? इसमें कितना आता है?' },
  },
  {
    act: 'span', word: 'SPAN', hindi: 'बित्ता', least: 13.0,
    say: { en: 'We can measure with our hand. This is a hand span. One. Two. Three. Four. Five. The table is five spans long!', hi: 'हम अपने हाथ से नाप सकते हैं। इसे बित्ता कहते हैं। एक। दो। तीन। चार। पाँच। मेज़ पाँच बित्ते लंबी है!' },
  },
  {
    act: 'steps', word: 'STEPS', hindi: 'कदम', least: 10.5,
    say: { en: 'We can measure with our feet too. One. Two. Three. Four. Five. Six. The mat is six steps long!', hi: 'हम अपने पैरों से भी नाप सकते हैं। एक। दो। तीन। चार। पाँच। छह। चटाई छह कदम लंबी है!' },
  },
  {
    act: 'ruler', word: 'RULER', hindi: 'स्केल', least: 12.0,
    say: { en: 'But hands and feet are not the same for everyone. So we use a ruler. The plank is one metre long!', hi: 'पर सबके हाथ-पैर एक जैसे नहीं होते। इसलिए हम स्केल से नापते हैं। यह तख़्ता एक मीटर लंबा है!' },
  },
  {
    act: 'balance', word: 'BALANCE', hindi: 'तराज़ू', least: 12.0,
    say: { en: 'This is a balance. The melon is heavy, so its side goes down. The feather is light, so its side goes up.', hi: 'यह तराज़ू है। तरबूज़ भारी है, इसलिए उसका पलड़ा नीचे जाता है। पंख हल्का है, इसलिए उसका पलड़ा ऊपर रहता है।' },
  },
  {
    act: 'weigh', word: 'WEIGH', hindi: 'तौलना', least: 15.5,
    say: { en: 'How many apples weigh the same as the melon? One. Two. Three. Four. Now both sides are level. The melon weighs as much as four apples!', hi: 'कितने सेब तरबूज़ के बराबर तुलेंगे? एक। दो। तीन। चार। अब दोनों पलड़े बराबर हैं। तरबूज़ चार सेब के बराबर भारी है!' },
  },
  {
    act: 'cups', word: 'CUPS', hindi: 'कप', least: 14.5,
    say: { en: 'How much water does the jug hold? Let us fill it cup by cup. One. Two. Three. Four. The jug holds four cups of water!', hi: 'जग में कितना पानी आता है? चलो इसे कप से भरें। एक। दो। तीन। चार। जग में चार कप पानी आता है!' },
  },
  {
    act: 'bye', word: 'MEASURE', hindi: 'नापना', least: 13.0,
    say: { en: 'Spans, steps and a ruler tell us how long. A balance tells us how heavy. Cups tell us how much. Well done, kids!', hi: 'बित्ता, कदम और स्केल बताते हैं कि कितना लंबा। तराज़ू बताता है कि कितना भारी। कप बताते हैं कि कितना आता है। शाबाश बच्चो!' },
  },
];

/**
 * The questions, written only, never spoken: after the words of a step, how much longer it then is, and its rounds. A card shows a thing of the lesson (`pic`) or a number (`n`); `right`: which one it is.
 * All their words, in all four languages, are in this one table.
 */
const ASK = {
  same: { en: 'What is always the same?', hi: 'हमेशा एक जैसा क्या है?', mr: 'नेहमी सारखे काय असते?', or: 'ସବୁବେଳେ ସମାନ କ\'ଣ?' },
  heavy: { en: 'Which is heavy?', hi: 'भारी क्या है?', mr: 'जड काय आहे?', or: 'କେଉଁଟି ଓଜନିଆ?' },
  light: { en: 'Which is light?', hi: 'हल्का क्या है?', mr: 'हलके काय आहे?', or: 'କେଉଁଟି ହାଲୁକା?' },
  apples: { en: 'How many apples?', hi: 'कितने सेब?', mr: 'किती सफरचंदे?', or: 'କେତୋଟି ସେଓ?' },
  cups: { en: 'How many cups?', hi: 'कितने कप?', mr: 'किती कप?', or: 'କେତେ କପ?' },
};
const GAMES = {
  ruler: { more: 9.5, rounds: [{ ask: ASK.same, cards: [{ pic: 'hand' }, { pic: 'ruler' }, { pic: 'foot' }], right: 1 }] },
  balance: { more: 16.5, rounds: [{ ask: ASK.heavy, cards: [{ pic: 'melon' }, { pic: 'feather' }], right: 0 }, { ask: ASK.light, cards: [{ pic: 'apple' }, { pic: 'feather' }, { pic: 'melon' }], right: 1 }] },
  weigh: { more: 9.5, rounds: [{ ask: ASK.apples, cards: [{ n: 3 }, { n: 4 }, { n: 5 }], right: 1 }] },
  cups: { more: 9.5, rounds: [{ ask: ASK.cups, cards: [{ n: 4 }, { n: 2 }, { n: 5 }], right: 0 }] },
};
/** A number of this lesson must be right on its cards too. */
for (const [act, want] of [['weigh', 4], ['cups', 4]]) { const r = GAMES[act].rounds[0]; if (r.cards[r.right].n !== want) throw new Error(`the right card of ${act} is not ${want}`); }

const stage = {
  id: STAGE,
  _comment: 'A corner of a village market in the morning, for measuring. All that is seen is the lesson\'s own (app/src/builders/paimana.js and its helpers); its sun goes with the play. WRITTEN BY tools/build/measurement.js: change the place there, not here.',
  sky: { hdri: 'chowk.jpg', intensity: 0.55, _comment: 'A town square in morning light, painted for this project: only for the soft light from all round and the shine in eyes, brass, glass and water.' },
  sun: { position: '-4.2 3.25 3.3', color: '#ffd296', intensity: 3.1, _comment: 'Low and golden, from the left behind the child; the play sets it.' },
  light: { sky: '#d3e0f4', ground: '#b08a62', intensity: 0.85 },
  fog: { color: '#d8c6a2', near: 24, far: 95 },
  shadows: true, shadow: { extent: 1.42, mapSize: 2048, centre: '0 0.7 -1.4', contact: 0 }, start: { position: '0 1.2 0', facing: 0 }, props: [],
};
/** key, text, Hindi letters: every word and figure that is written. */
const words = [...STEPS.slice(0, 7).flatMap((s) => [[`w${s.act}`, s.word, false], [`v${s.act}`, s.hindi, true]]), ...[1, 2, 3, 4, 5, 6].map((n) => [`n${n}`, String(n), false])];
const plan = { eye: 1.2, words, steps: STEPS.map(({ act, least }) => ({ act, word: act === 'bye' ? 'hello' : act, at: TIMES[act], long: least, length: Math.round(10 * (least + (GAMES[act]?.more ?? 0))) / 10, ...(GAMES[act] ? { rounds: GAMES[act].rounds } : {}) })) };

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add } = stepsFor(LESSON, await loadTables(), old), play = { id: 'paimanaPlay', build: 'paimana', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => add(say, Math.round(plan.steps[i].length * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('math-ukg-measurement'),
  notes:
    'A corner of a village market in the morning (app/stages/paimana.json, app/src/builders/paimana.js). A girl and her grandfather, the carpenter, measure what is there, and everything is true: five spans of her hand fill the table from edge to edge and a print of light stays of each, '
    + 'three of his fill the same table; six of her feet, heel to toe, fill the mat; the ruler lies on the plank from 0 to 100; a small round watermelon pulls one pan of a brass balance down, a feather leaves the other up, and four apples bring the beam level; four cups of water fill a glass jug mark by mark. '
    + 'The film calls it a melon in English and a watermelon in the other three languages: it is a small watermelon. After steps 4 to 7 a short question is written, never spoken, with pictures of the lesson\'s own things. '
    + 'The words are what the lesson has always said, so the clips are the old ones. Covers the sheet\'s UKG Maths "Measurement". Words, questions and layout come from tools/build/measurement.js, times from tools/build/measurement-times.json: change them there.',
  objects: [play], steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < STEPS[i].least * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.reduce((s, x) => s + x.duration, 0) / 1000} s); app/stages/${STAGE}.json`);
