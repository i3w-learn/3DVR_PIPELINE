#!/usr/bin/env node
/**
 * Lays out "Land and water": a girl and her grandfather stand with the child on an old fort, high on a hill, and look at the land and the water all round.
 *
 *   node tools/build/landforms.js     writes app/stages/nazara.json and app/lessons/gk-ukg-land-water-forms.json
 *
 * Straight ahead, far off, the snow mountains; to the right hills, and far to the right a desert; before the fort a plain with fields; a river from the snow through the plain to the sea on the left; beside it a lake; in
 * the sea an island; and far out the ocean. On a flat screen the view turns to each and comes nearer; in a headset the view never
 * moves, the land is turned round the fort in the dark between two steps. After hill, desert, lake, island and ocean one question with photographs of this land.
 *
 * THE WORDS ARE FIXED: the clips are recorded and cannot be made again, and no step may be shorter than it was. When a word is said, in each language, stands in tools/build/landwater-times.json. The place and the people:
 * app/src/builders/nazara.js and its helpers. The land itself: nazara-plan.js (where all lies), nazara-bhoomi.js (rain and rivers cut it), nazara-rang.js (what it is made of), nazara-chitra.js (the picture from the fort),
 * nazara-tat.js (shores and the river's way), nazara-patthar.js (sky, stone, and the finished files), nazara-cards.js (the photographs on the cards); run in this order after a change.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'gk-ukg-land-water-forms', STAGE = 'nazara', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./landwater-times.json', import.meta.url), 'utf8'));
/** The second at which the longest of the four recordings of a step ends. */
const SAID = [10.1, 8.4, 8.8, 9.1, 12.2, 7.7, 8.3, 10.0, 8.9, 9.9, 12.0];

/** The steps, in order: what each acts, its word, the least time it may take (milliseconds), and what is said. */
const STEPS = [
  { act: 'hello', word: 'LAND AND WATER', hindi: 'ज़मीन और पानी', length: 11500, say: { en: "Hello kids! We are standing on an old fort, high up on a hill. Look at the land and the water all around us!", hi: "नमस्ते बच्चो! हम पहाड़ी पर बने एक पुराने किले पर खड़े हैं। देखो, हमारे चारों ओर ज़मीन और पानी!" } },
  { act: 'mountain', word: 'MOUNTAIN', hindi: 'पहाड़', length: 10000, say: { en: "Far away are the mountains. A mountain is very, very high. Its top is covered with snow.", hi: "दूर पहाड़ हैं। पहाड़ बहुत, बहुत ऊँचा होता है। उसकी चोटी बर्फ़ से ढकी है।" } },
  { act: 'hill', word: 'HILL', hindi: 'पहाड़ी', length: 10500, say: { en: "Look to the right. These are hills. A hill is high land too, but smaller than a mountain.", hi: "दाईं ओर देखो। ये पहाड़ियाँ हैं। पहाड़ी भी ऊँची ज़मीन है, पर पहाड़ से छोटी।" } },
  { act: 'plain', word: 'PLAIN', hindi: 'मैदान', length: 10500, say: { en: "Down in front of us is a plain. The land is flat and wide. Farmers grow crops here.", hi: "हमारे सामने नीचे मैदान है। यहाँ ज़मीन समतल और चौड़ी है। किसान यहाँ फ़सल उगाते हैं।" } },
  { act: 'desert', word: 'DESERT', hindi: 'रेगिस्तान', length: 13500, say: { en: "Now look far to the right. This is a desert. It is dry and sandy, with very little water. A camel walks on the sand.", hi: "अब दूर दाईं ओर देखो। यह रेगिस्तान है। यह सूखा और रेतीला है, यहाँ पानी बहुत कम है। ऊँट रेत पर चलता है।" } },
  { act: 'river', word: 'RIVER', hindi: 'नदी', water: true, length: 9500, say: { en: "This is a river. Its water flows from the mountains, across the plain, all the way to the sea.", hi: "यह नदी है। इसका पानी पहाड़ों से निकलकर, मैदान से होते हुए, समुद्र तक बहता है।" } },
  { act: 'lake', word: 'LAKE', hindi: 'झील', water: true, length: 10000, say: { en: "This is a lake. It is water with land all around it. A boat floats on it.", hi: "यह झील है। इसके चारों ओर ज़मीन है, और बीच में पानी। इस पर एक नाव तैर रही है।" } },
  { act: 'sea', word: 'SEA', hindi: 'समुद्र', water: true, length: 11500, say: { en: "Now look to the left. This is the sea. It is very big, and its water is salty. Boats sail on it.", hi: "अब बाईं ओर देखो। यह समुद्र है। यह बहुत बड़ा है, और इसका पानी खारा है। इस पर नावें चलती हैं।" } },
  { act: 'island', word: 'ISLAND', hindi: 'द्वीप', length: 10500, say: { en: "This is an island. It is land with water all around it. A lighthouse stands on it.", hi: "यह द्वीप है। इसके चारों ओर पानी है, और बीच में ज़मीन। इस पर एक प्रकाश-स्तंभ खड़ा है।" } },
  { act: 'ocean', word: 'OCEAN', hindi: 'महासागर', water: true, length: 11500, say: { en: "Far, far away, the sea becomes an ocean. An ocean is the biggest water of all. Big ships cross it.", hi: "बहुत दूर, समुद्र महासागर बन जाता है। महासागर सबसे बड़ा जल है। बड़े जहाज़ उसे पार करते हैं।" } },
  { act: 'all', word: 'LAND AND WATER', hindi: 'ज़मीन और पानी', length: 13500, say: { en: "Mountains, hills, plains, deserts and islands are land. Rivers, lakes, seas and oceans are water. Well done, kids!", hi: "पहाड़, पहाड़ी, मैदान, रेगिस्तान और द्वीप ज़मीन हैं। नदी, झील, समुद्र और महासागर पानी हैं। शाबाश बच्चो!" } },
];

/** A question takes this long: the cards rise, a child looks and chooses (about four seconds), the right one lights by itself. */
const PLAY = 1.35 + 4.0 + 4.5;
/** What is on the sheet of pictures (tools/build/nazara-cards.js), in its order. */
const CARDS = ['mountain', 'hill', 'plain', 'desert', 'river', 'lake', 'sea', 'island', 'ocean'];
/** The questions, by the number of the step. `cards`: from the left; `right`: which of them it is; `from`: the second at which it is asked. Every sentence is written on the screen, never spoken. */
const GAME = {
  names: { en: ['Mountain', 'Hill', 'Plain', 'Desert', 'River', 'Lake', 'Sea', 'Island', 'Ocean'], hi: ['पहाड़', 'पहाड़ी', 'मैदान', 'रेगिस्तान', 'नदी', 'झील', 'समुद्र', 'द्वीप', 'महासागर'], mr: ['पर्वत', 'टेकडी', 'मैदान', 'वाळवंट', 'नदी', 'तलाव', 'समुद्र', 'बेट', 'महासागर'], or: ['ପର୍ବତ', 'ପାହାଡ଼', 'ସମତଳ', 'ମରୁଭୂମି', 'ନଦୀ', 'ହ୍ରଦ', 'ସମୁଦ୍ର', 'ଦ୍ୱୀପ', 'ମହାସାଗର'] },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  3: { from: 9.1, cards: ['hill', 'mountain'], right: 1, ask: { en: 'Which one is higher?', hi: 'कौन ज़्यादा ऊँचा है?', mr: 'जास्त उंच कोण?', or: 'କିଏ ଅଧିକ ଉଚ୍ଚ?' }, yes: { en: 'Yes! The mountain!', hi: 'हाँ! पहाड़!', mr: 'हो! पर्वत!', or: 'ହଁ! ପର୍ବତ!' } },
  5: { from: 12.5, cards: ['lake', 'desert'], right: 1, ask: { en: 'Where does the camel walk?', hi: 'ऊँट कहाँ चलता है?', mr: 'उंट कुठे चालतो?', or: 'ଓଟ କେଉଁଠି ଚାଲେ?' }, yes: { en: 'Yes! In the desert!', hi: 'हाँ! रेगिस्तान में!', mr: 'हो! वाळवंटात!', or: 'ହଁ! ମରୁଭୂମିରେ!' } },
  7: { from: 8.6, cards: ['lake', 'river'], right: 0, ask: { en: 'Which one is the lake?', hi: 'झील कौन सी है?', mr: 'तलाव कोणता?', or: 'ହ୍ରଦ କେଉଁଟି?' }, yes: { en: 'Yes! The lake!', hi: 'हाँ! झील!', mr: 'हो! तलाव!', or: 'ହଁ! ହ୍ରଦ!' } },
  9: { from: 9.2, cards: ['lake', 'island'], right: 1, ask: { en: 'Where is the island?', hi: 'द्वीप कहाँ है?', mr: 'बेट कुठे आहे?', or: 'ଦ୍ୱୀପ କେଉଁଠି?' }, yes: { en: 'Yes! The island!', hi: 'हाँ! द्वीप!', mr: 'हो! बेट!', or: 'ହଁ! ଦ୍ୱୀପ!' } },
  10: { from: 10.2, cards: ['ocean', 'river', 'lake'], right: 0, ask: { en: 'Which water is the biggest?', hi: 'सबसे बड़ा जल कौन सा है?', mr: 'सर्वात मोठं पाणी कोणतं?', or: 'ସବୁଠାରୁ ବଡ଼ ଜଳ କେଉଁଟି?' }, yes: { en: 'Yes! The ocean!', hi: 'हाँ! महासागर!', mr: 'हो! महासागर!', or: 'ହଁ! ମହାସାଗର!' } },
};
const gameOf = (n) => { const g = GAME[n]; return g ? { yours: Object.fromEntries(LANGS.map((l) => [l, g.from])), game: { cards: g.cards.map((c) => CARDS.indexOf(c)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: GAME.names[l] }])) } } : {}; };
/** No step is shorter than it was; one with a question is as long as the question needs. */
const lengthOf = (i) => Math.max(STEPS[i].length, GAME[i + 1] ? Math.ceil((GAME[i + 1].from + PLAY) * 10) * 100 : 0);

const stage = {
  id: STAGE,
  _comment: 'An old bastion of weathered stone high on a hill, for "Land and water". All that is seen is the lesson\'s own (app/src/builders/nazara.js and its helpers); it also turns the sun with the view and puts it back when it ends. WRITTEN BY tools/build/landforms.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.35, _comment: 'Only for a little shine in eyes and brass: the sky that is seen is the lesson\'s.' },
  sun: { position: '-6 8 5', color: '#ffe9c8', intensity: 3, _comment: 'Turned by the lesson.' },
  light: { sky: '#bcd2f6', ground: '#b08a66', intensity: 0.85 },
  shadows: true,
  shadow: { extent: 4.2, mapSize: 2048, centre: '0 0.9 -2.2', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [],
};
const plan = { steps: STEPS.map((s, i) => ({ word: s.word, hindi: s.hindi, ...(s.water ? { water: true } : {}), length: lengthOf(i) / 1000, said: SAID[i], ...gameOf(i + 1), at: Object.fromEntries(Object.keys(TIMES[s.act].en).map((w) => [w, Object.fromEntries(Object.entries(TIMES[s.act]).map(([l, t]) => [l, t[w]]))])) })) };
const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null), { steps, add } = stepsFor(LESSON, await loadTables(), old);
const play = { id: 'landPlay', build: 'nazara', contact: false, position: '0 0 0', params: { plan: JSON.stringify(plan) } };
for (const [i, s] of STEPS.entries()) add(s.say, lengthOf(i), { show: [play.id] });
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('gk-ukg-land-water-forms'),
  notes: 'A girl of five and her grandfather stand with the child on an old bastion of weathered stone, high on a hill (app/src/builders/nazara.js). All round lies one land as the voice describes it: snow mountains far ahead, hills to the right, a plain with fields before the fort, a desert far to the right, a river from the snow to the sea, a lake, the sea on the left with an island, the ocean beyond. On a flat screen the view turns to each form and comes nearer; in a headset the view never moves, the land is turned round the fort in the dark between two steps so that the form lies before the child. An eagle crosses before the snow and snow slides down; a light runs over the high and the lower tops; a farmer ploughs with two oxen; a camel with its rider walks along the crest of a dune; a light runs down the river to the sea, and once round the lake and the island; sailing boats, a lighthouse, a great ship and a whale. After hill, desert, lake, island and ocean one question with two or three photographs of this land. Last the five kinds of land glow gold as they are named, and the four waters blue. Words, times and the place come from tools/build/landforms.js and tools/build/landwater-times.json: change them there.',
  objects: [play],
  steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || JSON.stringify(before.audio) !== JSON.stringify(s.audio))) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < STEPS[i].length) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
