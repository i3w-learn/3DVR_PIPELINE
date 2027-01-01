#!/usr/bin/env node
/**
 * The Little Red Hen (नन्ही लाल मुर्गी), as one small film in a farm yard in Punjab, from sowing to harvest.
 *
 *   node tools/build/storyhen.js    writes app/stages/fasal.json
 *                                   and app/lessons/eng-lkg-story-red-hen.json
 *
 * The place and the play are app/src/builders/fasal.js and its helpers (fasal-*.js): a mud house with a painted
 * wall, a clay oven under a roof of straw, a stone hand mill, a string cot in the shade of a shisham, a pump with a
 * channel, and before the house the hen's own bed of earth, which is bare, then green, then gold, then stubble.
 * Behind it lies the great wheat field with its line of trees. The hen works on the left and in the field; her
 * three friends rest on the right: the duck in her tub, the dog on the ground, the cat on the cot.
 *
 *   1 hello    she comes out of her door; the three wave lazily           cool morning
 *   2 grains   near: her beak, the earth, one golden grain after another
 *   3 plant    "Who will help me plant the wheat?" "Not I", three times
 *   4 sow      a furrow, grain by grain, earth over it, row by row
 *   5 water    she lifts the little gate; the water runs; pop, the shoots  washed noon
 *   6 grow     sun and clouds run over; the wheat goes over her head       high summer
 *   7 cut      "Not I" again; the sickle, sheaves                         harvest light
 *   8 grind    "Not I"; the millstone, flour like snow                    warm afternoon
 *   9 bake     "Not I"; dough, the oven, the smell goes to three noses    evening
 *  10 eat      "I will!" three times; they come running
 *  11 share    she is still for a moment, then she breaks the loaf in four
 *  12 thanks   all eat; next time they will help                          lamp and stars
 *  13 moral    a new morning: all four in the field
 *
 * After steps 2, 5, 8, 11 and 13 she asks one small thing (GAME below); each right card is a golden ear in the jug by
 * the pump. Those steps are longer than they were, by the time a class needs to choose.
 *
 * When each word is spoken stands in tools/build/hen-times.json, for each language; every act goes by that file and by
 * the clips themselves (`ffprobe`). No second of the story stands here.
 *
 * What is said and its recordings are the lesson's own and are not changed here (checked at the end), and no step is
 * shorter than it was.
 *
 * The sheet asked for: LKG English "Story: The Little Red Hen".
 */

import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-story-red-hen';
const STAGE = 'fasal';
const LANGS = ['en', 'hi', 'mr', 'or'];
const r2 = (v) => Math.round(v * 100) / 100;

/* ------------------------------------------------------- what is said -- */

/** `least`: how long the step was, in seconds. `big` is written large (its rows), `small` under it; `key`: with which spoken word it comes. */
const STEPS = [
  { act: 'hello', least: 9.0, big: ['THE LITTLE', 'RED HEN'], small: 'नन्ही लाल मुर्गी', key: 'name', say: { en: 'Hello kids! Let us hear a story. It is called The Little Red Hen.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है नन्ही लाल मुर्गी।' } },
  { act: 'grains', least: 9.5, big: ['WHEAT'], small: 'गेहूँ', key: 'wheat', say: { en: 'One day, the little red hen was pecking in the yard. She found some grains of wheat.', hi: 'एक दिन नन्ही लाल मुर्गी आँगन में दाना चुग रही थी। उसे गेहूँ के कुछ दाने मिले।' } },
  { act: 'plant', least: 15.5, big: ['PLANT'], small: 'बोना', key: 'plant', say: { en: '"Who will help me plant the wheat?" asked the hen. "Not I," said the cat. "Not I," said the dog. "Not I," said the duck.', hi: '"गेहूँ बोने में कौन मेरी मदद करेगा?" मुर्गी ने पूछा। "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली।' } },
  { act: 'sow', least: 12.5, big: ['SOW'], small: 'बीज बोना', key: 'put', say: { en: '"Then I will plant it myself," said the hen. And she did. She put the grains in the ground, row by row.', hi: '"तो मैं ख़ुद बोऊँगी," मुर्गी ने कहा। और उसने बो दिया। उसने एक-एक कतार में दाने ज़मीन में डाले।' } },
  { act: 'water', least: 11.5, big: ['WATER'], small: 'पानी', key: 'water', say: { en: 'She let the water in. The water ran into her little field. Soon, small green shoots came up!', hi: 'उसने पानी छोड़ा। पानी उसके छोटे खेत में बह आया। जल्दी ही छोटे-छोटे हरे अंकुर निकल आए!' } },
  { act: 'grow', least: 9.5, big: ['GROW'], small: 'बढ़ना', key: 'grew', say: { en: 'The sun shone, and the wheat grew. It grew tall, and it turned gold!', hi: 'धूप खिली, और गेहूँ बढ़ने लगा। वह लंबा हो गया, और सुनहरा हो गया!' } },
  { act: 'cut', least: 15.5, big: ['CUT'], small: 'काटना', key: 'ask', say: { en: '"Who will help me cut the wheat?" "Not I," said the cat. "Not I," said the dog. "Not I," said the duck. So the hen cut it herself.', hi: '"गेहूँ काटने में कौन मेरी मदद करेगा?" "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली। तो मुर्गी ने ख़ुद गेहूँ काटा।' } },
  { act: 'grind', least: 17.0, big: ['GRIND'], small: 'पीसना', key: 'ask', say: { en: '"Who will help me grind the wheat?" "Not I," said the cat. "Not I," said the dog. "Not I," said the duck. So the hen turned the chakki, and made the flour herself.', hi: '"गेहूँ पीसने में कौन मेरी मदद करेगा?" "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली। तो मुर्गी ने ख़ुद चक्की चलाई और आटा बनाया।' } },
  { act: 'bake', least: 18.5, big: ['BAKE'], small: 'सेंकना', key: 'ask', say: { en: '"Who will help me bake the bread?" "Not I," said the cat. "Not I," said the dog. "Not I," said the duck. So the hen baked the bread herself. Mmm, it smelled so good!', hi: '"रोटी सेंकने में कौन मेरी मदद करेगा?" "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली। तो मुर्गी ने ख़ुद रोटी सेंकी। वाह, कितनी अच्छी ख़ुशबू आई!' } },
  { act: 'eat', least: 16.0, big: ['EAT'], small: 'खाना', key: 'ask', say: { en: '"Who will help me eat the bread?" asked the hen. "I will!" said the cat. "I will!" said the dog. "I will!" said the duck. And they all came running!', hi: '"रोटी खाने में कौन मेरी मदद करेगा?" मुर्गी ने पूछा। "मैं!" बिल्ली बोली। "मैं!" कुत्ता बोला। "मैं!" बत्तख बोली। और सब दौड़े चले आए!' } },
  { act: 'share', least: 13.5, big: ['SHARE'], small: 'बाँटना', key: 'share', say: { en: '"You did not help me," said the hen. But the little red hen was kind. She shared the bread with them all.', hi: '"तुमने मेरी मदद नहीं की," मुर्गी ने कहा। पर नन्ही लाल मुर्गी दयालु थी। उसने सबके साथ रोटी बाँटी।' } },
  { act: 'thanks', least: 10.5, big: ['THANK YOU'], small: 'धन्यवाद', key: 'thanks', say: { en: '"Thank you!" said the cat, the dog and the duck. "Next time, we will help you!"', hi: '"धन्यवाद!" बिल्ली, कुत्ते और बत्तख ने कहा। "अगली बार हम तुम्हारी मदद करेंगे!"' } },
  { act: 'moral', least: 10.0, big: ['WORK', 'TOGETHER'], small: 'मिलकर काम', key: 'work', say: { en: 'Always help with the work. When we all work together, we can all share the bread!', hi: 'काम में हमेशा मदद करो। जब हम सब मिलकर काम करते हैं, तो सब मिलकर रोटी खाते हैं!' } },
];

/* ----------------------------------------------------------- the game -- */

/**
 * The cards (app/src/builders/fasal-khel.js), in the order of LANGS; it is written, never spoken. After five of the
 * steps she asks one small thing; the right card gives one golden ear for the jug by the bread. `cards`: three of NAMES
 * by their place there (which is also their place on the sheet of pictures, tools/build/fasal-cards.js); `right`: which
 * of the three; `turn`: [spoken word, seconds after it] when all that the line tells has been seen, so that nothing of
 * the story is hidden by a card.
 */
const GAME = {
  asks: {
    grains: { ask: ['What did she find?', 'मुर्गी को क्या मिला?', 'कोंबडीला काय सापडलं?', 'କୁକୁଡ଼ାକୁ କ\'ଣ ମିଳିଲା?'], yes: ['Yes! Wheat!', 'हाँ! गेहूँ!', 'हो! गहू!', 'ହଁ! ଗହମ!'], cards: [1, 0, 2], right: 1, turn: ['grains', 2.6] },
    water: { ask: ['What do the plants need?', 'पौधों को क्या चाहिए?', 'रोपांना काय हवं?', 'ଗଛକୁ କ\'ଣ ଦରକାର?'], yes: ['Yes! Water!', 'हाँ! पानी!', 'हो! पाणी!', 'ହଁ! ପାଣି!'], cards: [3, 4, 5], right: 0, turn: ['shoots', 3.2] },
    grind: { ask: ['What comes out of the chakki?', 'चक्की से क्या निकलता है?', 'जात्यातून काय निघतं?', 'ଚକିରୁ କ\'ଣ ବାହାରେ?'], yes: ['Yes! Flour!', 'हाँ! आटा!', 'हो! पीठ!', 'ହଁ! ଅଟା!'], cards: [7, 3, 6], right: 2, turn: ['flour', 3.8] },
    share: { ask: ['What did the hen do?', 'मुर्गी ने क्या किया?', 'कोंबडीने काय केलं?', 'କୁକୁଡ଼ା କ\'ଣ କଲା?'], yes: ['Yes! She shared!', 'हाँ! उसने बाँटकर खाया!', 'हो! तिने वाटून खाल्लं!', 'ହଁ! ସେ ବାଣ୍ଟି ଖାଇଲା!'], cards: [9, 8, 10], right: 1, turn: ['share', 5.4] },
    moral: { ask: ['What do good friends do?', 'अच्छे दोस्त क्या करते हैं?', 'चांगले मित्र काय करतात?', 'ଭଲ ସାଙ୍ଗ କ\'ଣ କରନ୍ତି?'], yes: ['Yes! They help!', 'हाँ! वे मदद करते हैं!', 'हो! ते मदत करतात!', 'ହଁ! ସେମାନେ ସାହାଯ୍ୟ କରନ୍ତି!'], cards: [11, 12, 13], right: 0, turn: ['share', 3.4] },
  },
  wrong: ['Not this one. Try again!', 'यह नहीं। फिर से देखो!', 'हे नाही. पुन्हा बघ!', 'ଏହା ନୁହେଁ। ପୁଣି ଦେଖ!'],
  names: [
    ['Wheat', 'गेहूँ', 'गहू', 'ଗହମ'], ['Stones', 'पत्थर', 'दगड', 'ପଥର'], ['Leaves', 'पत्ते', 'पानं', 'ପତ୍ର'],
    ['Water', 'पानी', 'पाणी', 'ପାଣି'], ['Milk', 'दूध', 'दूध', 'କ୍ଷୀର'], ['Sand', 'रेत', 'वाळू', 'ବାଲି'],
    ['Flour', 'आटा', 'पीठ', 'ଅଟା'], ['Grains', 'दाने', 'दाणे', 'ଦାନା'],
    ['Shared', 'बाँट दी', 'वाटली', 'ବାଣ୍ଟିଲା'], ['Hid it', 'छिपा दी', 'लपवली', 'ଲୁଚାଇଲା'], ['Ate alone', 'अकेले खाई', 'एकटी खाल्ली', 'ଏକା ଖାଇଲା'],
    ['Help', 'मदद', 'मदत', 'ସାହାଯ୍ୟ'], ['Sleep', 'सोना', 'झोपणं', 'ଶୋଇବା'], ['Run away', 'भागना', 'पळणं', 'ପଳାଇବା'],
  ],
  /** How long a class may look and choose, and how long the answer is celebrated before the next step. */
  choose: 6.6, joy: 4.5,
};

/* ------------------------------------------------------------ the times -- */

const run = promisify(execFile), two = (n) => String(n).padStart(2, '0');
const lengthOf = async (lang, n) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${two(n)}.mp3`)])).stdout);
const CLIPS = await Promise.all(STEPS.map((_, i) => Promise.all(LANGS.map((lang) => lengthOf(lang, i + 1)))));
const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'hen-times.json'), 'utf8'));
const plan = {
  steps: STEPS.map((s, i) => {
    const at = TIMES[`s${two(i + 1)}`], clip = Object.fromEntries(LANGS.map((lang, l) => [lang, r2(CLIPS[i][l])]));
    for (const [word, by] of Object.entries(at)) for (const lang of LANGS) if (!(by[lang] >= 0)) throw new Error(`step ${i + 1}: when is "${word}" said in ${lang}?`);
    if (!at[s.key]) throw new Error(`step ${i + 1}: no word "${s.key}" in hen-times.json`);
    const g = GAME.asks[s.act], by = (list) => Object.fromEntries(LANGS.map((lang, l) => [lang, list[l]])), yours = g && Object.fromEntries(LANGS.map((lang) => [lang, r2(Math.max(clip[lang] + 0.35, at[g.turn[0]][lang] + g.turn[1]))])), game = g && { ask: by(g.ask), yes: by(g.yes), wrong: by(GAME.wrong), cards: g.cards.map((n) => ({ of: n, name: by(GAME.names[n]) })), right: g.right, yours, joy: GAME.joy };
    return { act: s.act, length: Math.max(s.least, r2(Math.max(...CLIPS[i]) + 0.8), g ? r2(Math.max(...Object.values(yours)) + GAME.choose + GAME.joy) : 0), clip, at, big: s.big, small: s.small, key: s.key, ...(g && { game }) };
  }),
};

/* ----------------------------------------------------------- the lesson -- */

const stage = {
  id: STAGE,
  _comment:
    'The farm yard of The Little Red Hen in Punjab: her house, oven, millstone, field and pump, the cot under the shisham, the great wheat field behind. All of it, sky and light too, is the play\'s own ' +
    '(app/src/builders/fasal.js and its helpers). WRITTEN BY tools/build/storyhen.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.35, _comment: 'Only for a little shine in eyes, water and brass: the sky that is seen is the play\'s.' },
  sun: { position: '-4.4 5.6 3.2', color: '#fff0d2', intensity: 3.0, _comment: 'From the left, a little from in front: it lights every face from its side. The play moves it with the hour of the day.' },
  light: { sky: '#c4d8f4', ground: '#c89a68', intensity: 0.9 },
  shadows: true,
  shadow: { extent: 4.6, mapSize: 2048, centre: '0.2 0.5 -3.1', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), tables = await loadTables(), old = await fs.readFile(file, 'utf8').then(JSON.parse);
const { steps, add: step } = stepsFor(LESSON, tables, null);
const play = { id: 'henPlay', build: 'fasal', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach((s, i) => step(s.say, Math.round(plan.steps[i].length * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('eng-lkg-story-red-hen'),
  notes:
    'The Little Red Hen as one small film in a farm yard in Punjab, from sowing to harvest (app/stages/fasal.json, app/src/builders/fasal.js). A small red hen, every feather her own, with a blue checked scarf and wings that hold like hands, works on the left and in her own bed of earth in the middle; ' +
    'her three lazy, lovable friends rest on the right: a ginger cat on a string cot, a brown dog under the shisham, a white duck in a tub. The field is bare earth, then shoots, green, gold and stubble; the day goes from a cool morning to stars. ' +
    'Everything named can be touched and answers in two ways. The Hindi clip of step 10 was recorded without its last words (the duck\'s "मैं!" and "और सब दौड़े चले आए!"); they are acted in the quiet after it. ' +
    'When each word is spoken stands in tools/build/hen-times.json. Covers the sheet\'s LKG English "Story: The Little Red Hen". Words, layout and times come from tools/build/storyhen.js: change them there.',
  objects: [play],
  steps,
};

for (const [i, s] of steps.entries()) {
  const before = old.steps[i];
  if (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio || s.duration < STEPS[i].least * 1000 - 1) throw new Error(`step ${i + 1} would change what is said, or be shorter`);
}
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
