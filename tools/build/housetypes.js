#!/usr/bin/env node
/**
 * Lay out "Types of houses" (UKG EVS): "Many kinds of houses".
 *
 *   node tools/build/housetypes.js     writes app/stages/basera.json and app/lessons/evs-ukg-types-of-houses.json
 *
 * A girl and a boy carry a lantern made of a snail's shell and look for the house in which it may shine. Every house is built before the child's eyes out of
 * what the voice says it is made of, in a world of its own, and then somebody lives in it:
 *
 *   1 the village field in the evening     2 HUT: mud goes on a frame of twigs, straw on the rafters     3 PUCCA HOUSE: bricks row by row, cement over them
 *   4 FLATS: floor on floor, a family lives on each                 5 HOUSEBOAT: carved wood on a misty lake      6 IGLOO: blocks of snow in a spiral
 *   7 TENT: cloth goes up over poles in the desert                  8 STILT HOUSE: the river rises, the floor stays dry      9 TREE HOUSE in a great banyan
 *   10 all eight, small and lit, in the night; the lantern shines on the child
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was. When a word is said, in each language, stands
 * in tools/build/houses-times.json. All that is seen: app/src/builders/basera.js and its helpers; pictures: tools/build/basera-pictures.js; people: tools/build/basera-make.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-ukg-types-of-houses', STAGE = 'basera';
const TIMES = JSON.parse(await fs.readFile(new URL('./houses-times.json', import.meta.url), 'utf8'));
/** The second at which the longest of the four recordings of a step ends. */
const SAID = [8.4, 5.1, 7.6, 6.4, 7.5, 5.3, 8.4, 8.6, 5.5, 5.7];
/** The steps, in order: the name that comes up, the least time a step may take (milliseconds), and what is said. */
const STEPS = [
  { word: 'HOUSES', hindi: 'घर', length: 10000, say: { en: 'Hello kids! People live in many kinds of houses. Let us go and see them.', hi: 'नमस्ते बच्चो! लोग कई तरह के घरों में रहते हैं। चलो, उन्हें देखने चलें।' } },
  { word: 'HUT', hindi: 'झोपड़ी', length: 9000, say: { en: 'This is a hut. It is made of mud and straw.', hi: 'यह झोपड़ी है। यह मिट्टी और घास-फूस से बनी है।' } },
  { word: 'PUCCA HOUSE', hindi: 'पक्का घर', length: 10500, say: { en: 'This is a pucca house. It is made of bricks and cement. It is strong.', hi: 'यह पक्का घर है। यह ईंट और सीमेंट से बना है। यह मज़बूत है।' } },
  { word: 'FLATS', hindi: 'फ़्लैट', length: 9000, say: { en: 'These are flats. Many families live here, one above the other.', hi: 'ये फ़्लैट हैं। इनमें बहुत से परिवार एक के ऊपर एक रहते हैं।' } },
  { word: 'HOUSEBOAT', hindi: 'हाउसबोट', length: 9500, say: { en: 'This is a houseboat. It floats on the water, and people live in it.', hi: 'यह हाउसबोट है। यह पानी पर तैरती है, और लोग इसमें रहते हैं।' } },
  { word: 'IGLOO', hindi: 'इग्लू', length: 9000, say: { en: 'This is an igloo. It is made of blocks of ice and snow.', hi: 'यह इग्लू है। यह बर्फ़ के टुकड़ों से बना है।' } },
  { word: 'TENT', hindi: 'तंबू', length: 10500, say: { en: 'This is a tent. It is made of cloth. People can carry it from place to place.', hi: 'यह तंबू है। यह कपड़े से बना है। लोग इसे एक जगह से दूसरी जगह ले जा सकते हैं।' } },
  { word: 'STILT HOUSE', hindi: 'खंभों पर घर', length: 10500, say: { en: 'This is a stilt house. It stands on tall poles, so the water stays below it.', hi: 'यह खंभों पर बना घर है। यह ऊँचे खंभों पर खड़ा है, ताकि पानी नीचे ही रहे।' } },
  { word: 'TREE HOUSE', hindi: 'पेड़ घर', length: 9000, say: { en: 'This is a tree house. It is built high up in a tree.', hi: 'यह पेड़ घर है। यह एक पेड़ पर ऊँचाई पर बना है।' } },
  { word: 'HOUSES', hindi: 'घर', length: 9000, say: { en: 'There are many kinds of houses. What kind of house do you live in?', hi: 'घर कई तरह के होते हैं। तुम किस तरह के घर में रहते हो?' } },
];
/** A question takes this long: the cards rise, a child looks and chooses, the right one lights by itself, a window lights in the lantern. */
const LANGS = ['en', 'hi', 'mr', 'or'], PLAY = 1.35 + 5.4 + 4.5;
/** What is on the sheet of pictures (tools/build/basera-cards.js), in its order. */
const CARDS = ['mud', 'ice', 'cloth', 'pucca', 'tent', 'igloo', 'boat', 'flats', 'hut', 'snow', 'straw', 'bricks', 'stilt'];
/** The questions, by the number of the step. `cards`: from the left; `right`: which of them it is; `from`: the second at which it is asked. Every sentence is written on the screen, never spoken. */
const GAME = {
  names: {
    en: ['Mud and straw', 'Ice', 'Cloth', 'Pucca house', 'Tent', 'Igloo', 'Houseboat', 'Flats', 'Hut', 'Ice and snow', 'Straw', 'Bricks', 'Stilt house'],
    hi: ['मिट्टी, घास-फूस', 'बर्फ़', 'कपड़ा', 'पक्का घर', 'तंबू', 'इग्लू', 'हाउसबोट', 'फ़्लैट', 'झोपड़ी', 'बर्फ़', 'घास-फूस', 'ईंट', 'खंभों पर घर'],
    mr: ['माती, गवत', 'बर्फ', 'कापड', 'पक्कं घर', 'तंबू', 'इग्लू', 'हाउसबोट', 'सदनिका', 'झोपडी', 'बर्फ', 'गवत', 'विटा', 'खांबांवरचं घर'],
    or: ['ମାଟି, ନଡ଼ା', 'ବରଫ', 'କପଡ଼ା', 'ପକ୍କା ଘର', 'ତମ୍ବୁ', 'ଇଗ୍ଲୁ', 'ହାଉସବୋଟ', 'ଫ୍ଲାଟ', 'କୁଡ଼ିଆ ଘର', 'ବରଫ', 'ନଡ଼ା', 'ଇଟା', 'ଖୁଣ୍ଟ ଉପର ଘର'],
  },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  2: { from: 8.8, cards: ['mud', 'ice', 'cloth'], right: 0, ask: { en: 'What is a hut made of?', hi: 'झोपड़ी किससे बनती है?', mr: 'झोपडी कशापासून बनते?', or: 'କୁଡ଼ିଆ ଘର କେଉଁଥିରେ ତିଆରି?' }, yes: { en: 'Yes! Mud and straw!', hi: 'हाँ! मिट्टी और घास-फूस!', mr: 'हो! माती आणि गवत!', or: 'ହଁ! ମାଟି ଓ ନଡ଼ା!' } },
  3: { from: 11.5, cards: ['tent', 'pucca', 'igloo'], right: 1, ask: { en: 'Which house is made of bricks?', hi: 'ईंटों से कौन सा घर बना है?', mr: 'विटांचं घर कोणतं?', or: 'କେଉଁ ଘର ଇଟାରେ ତିଆରି?' }, yes: { en: 'Yes! The pucca house!', hi: 'हाँ! पक्का घर!', mr: 'हो! पक्कं घर!', or: 'ହଁ! ପକ୍କା ଘର!' } },
  5: { from: 9.2, cards: ['flats', 'hut', 'boat'], right: 2, ask: { en: 'Which house floats?', hi: 'कौन सा घर पानी पर तैरता है?', mr: 'कोणतं घर पाण्यावर तरंगतं?', or: 'କେଉଁ ଘର ପାଣିରେ ଭାସେ?' }, yes: { en: 'Yes! The houseboat!', hi: 'हाँ! हाउसबोट!', mr: 'हो! हाउसबोट!', or: 'ହଁ! ହାଉସବୋଟ!' } },
  6: { from: 8.8, cards: ['straw', 'snow', 'bricks'], right: 1, ask: { en: 'What is an igloo made of?', hi: 'इग्लू किससे बनता है?', mr: 'इग्लू कशापासून बनतं?', or: 'ଇଗ୍ଲୁ କେଉଁଥିରେ ତିଆରି?' }, yes: { en: 'Yes! Ice and snow!', hi: 'हाँ! बर्फ़!', mr: 'हो! बर्फ!', or: 'ହଁ! ବରଫ!' } },
  8: { from: 10.4, cards: ['stilt', 'igloo', 'tent'], right: 0, ask: { en: 'Which house stands on poles?', hi: 'खंभों पर कौन सा घर है?', mr: 'खांबांवर कोणतं घर आहे?', or: 'କେଉଁ ଘର ଖୁଣ୍ଟ ଉପରେ ଅଛି?' }, yes: { en: 'Yes! The stilt house!', hi: 'हाँ! खंभों पर बना घर!', mr: 'हो! खांबांवरचं घर!', or: 'ହଁ! ଖୁଣ୍ଟ ଉପର ଘର!' } },
};
const gameOf = (n) => { const g = GAME[n]; return { yours: Object.fromEntries(LANGS.map((l) => [l, g.from])), game: { cards: g.cards.map((c) => CARDS.indexOf(c)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: GAME.names[l] }])) } }; };
/** No step is shorter than it was; one with a question is as long as the question needs. */
const lengthOf = (i) => Math.max(STEPS[i].length, GAME[i + 1] ? Math.ceil((GAME[i + 1].from + PLAY) * 10) * 100 : 0);
const plan = { steps: STEPS.map(({ word, hindi }, i) => ({ word, hindi, length: lengthOf(i) / 1000, said: SAID[i], at: TIMES[`s${String(i + 1).padStart(2, '0')}`], ...(GAME[i + 1] ? gameOf(i + 1) : {}) })) };
const stage = {
  id: STAGE,
  _comment: 'Nothing but light: the nine worlds of "Many kinds of houses" are the lesson\'s own (app/src/builders/basera.js and its helpers), which also turns the sun and the light of the sky from world to world and puts them back when it ends. WRITTEN BY tools/build/housetypes.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.35, _comment: 'Only for a little shine in eyes and wet things: the sky that is seen is the lesson\'s.' },
  sun: { position: '-6 8 5', color: '#ffe4b8', intensity: 2.9, _comment: 'Turned by the lesson from world to world.' },
  light: { sky: '#d5e6f5', ground: '#a99a68', intensity: 1.0 },
  shadows: true,
  shadow: { extent: 7.2, mapSize: 2048, centre: '0 1.2 -4.6', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [],
};
const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null), { steps, add } = stepsFor(LESSON, await loadTables(), old);
const play = { id: 'houses', build: 'basera', contact: false, position: '0 0 0', params: { plan: JSON.stringify(plan) } };
for (const [i, s] of STEPS.entries()) add(s.say, lengthOf(i), { show: [play.id] });
const lesson = {
  id: LESSON, template: old?.template ?? 'identify', stage: STAGE, music: musicOf('evs-ukg-types-of-houses'),
  notes: 'A girl and a boy carry a lantern made of a snail\'s shell through nine worlds and look for the house in which it may shine (app/src/builders/basera.js). Each house is large and real, is built before the child\'s eyes out of what the voice says it is made of, and then somebody lives in it. '
    + '1: a village field in the evening. 2 hut: mud on a frame of twigs, straw on the rafters. 3 pucca house: bricks and cement. 4 flats: floor on floor, a family on each. 5 houseboat on a misty lake. 6 igloo of snow blocks. 7 tent of cloth in the desert. 8 stilt house: the river rises, the floor stays dry. 9 tree house in a banyan. 10: all eight in the night; the lantern shines on the child. After 2, 3, 5, 6 and 8 three picture cards ask one small question on the screen (never spoken); each answer lights a window in the lantern, and the right one lights by itself if nobody plays. '
    + 'Words, times and the place come from tools/build/housetypes.js and tools/build/houses-times.json: change them there.',
  objects: [play], steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || JSON.stringify(before.audio) !== JSON.stringify(s.audio))) throw new Error(`step ${i + 1} would change what is said`); if (before && s.duration < STEPS[i].length) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
