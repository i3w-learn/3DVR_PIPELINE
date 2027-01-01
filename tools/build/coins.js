#!/usr/bin/env node
/**
 * "Our money" (LKG maths of the sheet, "Indian coins and notes") as one small film in a corner shop on a warm morning.
 *
 *   node tools/build/coins.js    writes app/stages/dukaan.json and app/lessons/math-lkg-indian-coins.json
 *
 * The shutter goes up, the sun comes in, the shopkeeper greets; a girl of five comes in from the lane with a small cloth purse. The four coins ring on the felt;
 * then each comes forward alone, stands big before the child as it is named, spins like a real coin and stands up again. The four notes slide out of the purse
 * like a fan; then each alone, thin paper in a light draught, and its colour glows round the felt when it is said. Last she buys a lollipop: the five rupee coin
 * goes from her hand into his, and the lollipop comes over the counter.
 *
 * Four times something is asked, and once the child pays: the money itself hops on three small trays, and a right answer puts a sweet in the girl's jar (GAME, below).
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was: both are checked below. When a word is said, in
 * each language, stands in tools/build/coin-times.json; every act goes by that. The coins and notes themselves are drawn by tools/build/rupees.js.
 *
 * What is seen: app/src/builders/dukaan.js and its helpers; their shapes and pictures come from tools/build/dukaan-make.js and dukaan-pictures.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-lkg-indian-coins', STAGE = 'dukaan', LANGS = ['en', 'hi', 'mr', 'or'];
/** No step is ever shorter than this (seconds). */
const LEAST = [9, 9, 7.5, 7.5, 7.5, 7.5, 9, 7.5, 7.5, 7.5, 7.5, 8, 8, 8];
/** How long each step is (seconds): a game of cards has its time. */
const LONG = [9, 9, 8, 8, 8.4, 16, 9, 16, 8, 8, 16.5, 17, 17, 10];
const TIMES = JSON.parse(await fs.readFile(new URL('./coin-times.json', import.meta.url), 'utf8'));

/** The steps: what is done (`act`), the number and the word that stand there, what is said (English and Hindi; the other languages keep what they have). */
const STEPS = [
  { act: 'hello', word: 'MONEY', hindi: 'पैसे', say: { en: 'Hello kids! This is a shop. Today we will learn about our money.', hi: 'नमस्ते बच्चो! यह एक दुकान है। आज हम अपने पैसों के बारे में सीखेंगे।' } },
  { act: 'coins', word: 'COINS', hindi: 'सिक्के', say: { en: 'These are coins. Coins are round and made of metal.', hi: 'ये सिक्के हैं। सिक्के गोल होते हैं और धातु के बने होते हैं।' } },
  { act: 'coin1', number: 1, word: 'RUPEE', hindi: 'एक रुपया', say: { en: 'This is a one rupee coin.', hi: 'यह एक रुपये का सिक्का है।' } },
  { act: 'coin2', number: 2, word: 'RUPEES', hindi: 'दो रुपये', say: { en: 'This is a two rupee coin.', hi: 'यह दो रुपये का सिक्का है।' } },
  { act: 'coin5', number: 5, word: 'RUPEES', hindi: 'पाँच रुपये', say: { en: 'This is a five rupee coin. It is golden.', hi: 'यह पाँच रुपये का सिक्का है। यह सुनहरा है।' } },
  { act: 'coin10', number: 10, word: 'RUPEES', hindi: 'दस रुपये', say: { en: 'This is a ten rupee coin. It has two colours.', hi: 'यह दस रुपये का सिक्का है। इसमें दो रंग हैं।' } },
  { act: 'notes', word: 'NOTES', hindi: 'नोट', say: { en: 'These are notes. Notes are made of paper.', hi: 'ये नोट हैं। नोट काग़ज़ के बने होते हैं।' } },
  { act: 'note10', number: 10, word: 'RUPEES', hindi: 'दस रुपये', say: { en: 'This is a ten rupee note. It is brown.', hi: 'यह दस रुपये का नोट है। यह भूरे रंग का है।' } },
  { act: 'note20', number: 20, word: 'RUPEES', hindi: 'बीस रुपये', say: { en: 'This is a twenty rupee note. It is green and yellow.', hi: 'यह बीस रुपये का नोट है। यह हरा-पीला है।' } },
  { act: 'note50', number: 50, word: 'RUPEES', hindi: 'पचास रुपये', say: { en: 'This is a fifty rupee note. It is blue.', hi: 'यह पचास रुपये का नोट है। यह नीले रंग का है।' } },
  { act: 'note100', number: 100, word: 'RUPEES', hindi: 'सौ रुपये', say: { en: 'This is a hundred rupee note. It is purple.', hi: 'यह सौ रुपये का नोट है। यह बैंगनी रंग का है।' } },
  { act: 'price', word: 'LOLLIPOP', hindi: 'लॉलीपॉप', say: { en: 'Let us buy a lollipop. It costs five rupees.', hi: 'चलो, एक लॉलीपॉप ख़रीदते हैं। इसका दाम पाँच रुपये है।' } },
  { act: 'pay', number: 5, word: 'RUPEES', hindi: 'पाँच रुपये', say: { en: 'We give the shopkeeper a five rupee coin.', hi: 'हम दुकानदार को पाँच रुपये का सिक्का देते हैं।' } },
  { act: 'thanks', word: 'THANK YOU', hindi: 'धन्यवाद', say: { en: 'The shopkeeper gives us the lollipop. Thank you!', hi: 'दुकानदार हमें लॉलीपॉप देता है। धन्यवाद!' } },
];

/**
 * What is asked, by the number of the step: which money hops on the three trays from the left, which of it is right (from 0), and every sentence, in every language.
 * It is written on the screen, never spoken, and spelled as the lesson spells it. When it is asked: `yours` in app/src/builders/dukaan-acts.js, after the last spoken word.
 */
const say = (en, hi, mr, or) => ({ en, hi, mr, or }), RUPEES = (n) => say(...LANGS.map(() => `₹${n}`));
const GAME = {
  wrong: say('Look again!', 'फिर से देखो!', 'पुन्हा बघा!', 'ପୁଣି ଦେଖ!'),
  6: { cards: ['coin2', 'coin5', 'coin1'], right: 1, names: [RUPEES(2), RUPEES(5), RUPEES(1)], ask: say('Which one is five rupees?', 'पाँच रुपये का सिक्का कौन-सा है?', 'पाच रुपयांचे नाणे कोणते?', 'ପାଞ୍ଚ ଟଙ୍କିଆ ମୁଦ୍ରା କେଉଁଟି?'), yes: say('Yes! Five rupees!', 'हाँ! पाँच रुपये!', 'हो! पाच रुपये!', 'ହଁ! ପାଞ୍ଚ ଟଙ୍କା!') },
  8: { cards: ['note10', 'lolly', 'coin10'], right: 2, names: [say('note', 'नोट', 'नोट', 'ନୋଟ୍'), say('lollipop', 'लॉलीपॉप', 'लॉलीपॉप', 'ଲଲିପପ୍'), say('coin', 'सिक्का', 'नाणे', 'ମୁଦ୍ରା')], ask: say('Which one is a coin?', 'सिक्का कौन-सा है?', 'नाणे कोणते?', 'ମୁଦ୍ରା କେଉଁଟି?'), yes: say('Yes! A coin!', 'हाँ! सिक्का!', 'हो! नाणे!', 'ହଁ! ମୁଦ୍ରା!') },
  11: { cards: ['note50', 'note100', 'note20'], right: 0, names: [RUPEES(50), RUPEES(100), RUPEES(20)], ask: say('Which note is fifty?', 'पचास रुपये का नोट कौन-सा है?', 'पन्नास रुपयांची नोट कोणती?', 'ପଚାଶ ଟଙ୍କିଆ ନୋଟ୍ କେଉଁଟି?'), yes: say('Yes! Fifty rupees!', 'हाँ! पचास रुपये!', 'हो! पन्नास रुपये!', 'ହଁ! ପଚାଶ ଟଙ୍କା!') },
  12: { cards: ['coin1', 'coin10', 'coin5'], right: 2, names: [RUPEES(1), RUPEES(10), RUPEES(5)], ask: say('How much is the lollipop?', 'लॉलीपॉप कितने का है?', 'लॉलीपॉपची किंमत किती?', 'ଲଲିପପ୍ ର ଦାମ କେତେ?'), yes: say('Yes! Five rupees!', 'हाँ! पाँच रुपये!', 'हो! पाच रुपये!', 'ହଁ! ପାଞ୍ଚ ଟଙ୍କା!') },
  13: { cards: ['coin2', 'coin5', 'coin1'], right: 1, names: [RUPEES(2), RUPEES(5), RUPEES(1)], ask: say('Now you! Give five rupees.', 'अब तुम! पाँच रुपये दो।', 'आता तू! पाच रुपये दे.', 'ଏବେ ତୁମେ! ପାଞ୍ଚ ଟଙ୍କା ଦିଅ।'), yes: say('Yes! Thank you!', 'हाँ! धन्यवाद!', 'हो! धन्यवाद!', 'ହଁ! ଧନ୍ୟବାଦ!') },
};
const gameOf = (n) => { const g = GAME[n]; return g ? { game: { cards: g.cards, right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: g.names.map((w) => w[l]) }])) } } : {}; };

const stage = {
  id: STAGE,
  _comment:
    "A corner shop in an Indian town on a warm morning, for the lesson about money. All that is seen is the lesson's own (app/src/builders/dukaan.js and its helpers). WRITTEN BY tools/build/coins.js: change the place there, not here.",
  sky: { hdri: 'indriya.jpg', intensity: 0.6, _comment: 'Only for its soft light: what is seen of the lane is the play\'s own picture.' },
  sun: { position: '-4.8 2.4 2.7', color: '#ffe2bd', intensity: 2.6, _comment: 'Through the open left side of the shop, low and warm. Where it falls is worked out in the play\'s own materials (dukaan-dhoop.js).' },
  light: { sky: '#fff1de', ground: '#b98f6a', intensity: 0.72 },
  shadows: true,
  shadow: { extent: 1.6, mapSize: 2048, centre: '0 0.9 -0.6', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null), { steps, add } = stepsFor(LESSON, await loadTables(), old);
for (const [i] of STEPS.entries()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const plan = { steps: STEPS.map(({ act, number, word, hindi }, i) => ({ act, ...(number ? { number } : {}), word, hindi, length: LONG[i], at: TIMES[`s${String(i + 1).padStart(2, '0')}`], ...gameOf(i + 1) })) };
const play = { id: 'shopPlay', build: 'dukaan', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => add(say, Math.round(LONG[i] * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('math-lkg-indian-coins'),
  notes:
    'Indian money, as one small film in a corner shop on a warm morning (app/stages/dukaan.json, app/src/builders/dukaan.js). The coins and notes are drawn by tools/build/rupees.js and are seen true in size to each other. ' +
    'Words, layout and times come from tools/build/coins.js and tools/build/coin-times.json: change them there.',
  objects: [play],
  steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
