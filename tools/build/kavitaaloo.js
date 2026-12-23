#!/usr/bin/env node
/**
 * Lay out the Hindi poem "आलू कचालू बेटा कहाँ गए थे" as a little play on a
 * plain page, and write its place.
 *
 *   node tools/build/kavitaaloo.js
 *     writes app/stages/aloomanch.json and app/lessons/hin-nur-kavita-aloo.json
 *
 * The place (app/stages/aloomanch.json): one soft butter-yellow all round,
 * overhead and underfoot, and nothing in it (app/src/builders/studio.js).
 * It was a wholesale vegetable market: a tin roof on steel posts, heaps,
 * carts, shops and flats beyond, and on a crate in the middle of it all the
 * potatoes, each about as big as a hand. The eye went everywhere but to them.
 *
 * The play (`aloonatak`, app/src/builders/aloonatak.js) is on one low oval
 * stand close in front of the child, with a pale round of light behind it:
 * a basket of sleepy brinjals, Beta Aloo (1.05 m tall, a blue cap) and Mummy
 * Aloo (1.25 m, a pink sari and a bindi). A step is a line of the poem, and
 * the line is ACTED as it is said:
 *
 *   1 hello     Beta Aloo waves, yawns, and hops into the basket to sleep
 *   2 कहाँ गए थे?  Mummy comes looking, a hand over her eyes, a "?" beside her
 *   3 सो रहे थे    she finds him asleep among the brinjals, the Zs rising
 *   4 लात मारी, रो रहे थे  the brinjal beside him stretches in its sleep, its
 *               foot bumps him out of the basket, and he cries. Nobody is hurt.
 *   5 प्यार किया, हँस रहे थे  Mummy hugs him, hearts rise, and he laughs
 *   6 together  the whole play again, a line at a time, and then a dance
 *   7 bye       both wave
 *
 * The line being said is written over their heads in Hindi, its key word in
 * colour. It is drawn by the browser's text shaper: the solid letters have no
 * Hindi vowel signs, and the old step wrote POTATO, SLEEP, KICK and LOVE in
 * English over a Hindi poem instead.
 *
 * Said in Hindi in every language; the English, Marathi and Odia clips add
 * the meaning. Words and clips are as they were recorded.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-nur-kavita-aloo';
const STAGE = 'aloomanch';

const LINE = {
  one: { hi: 'आलू कचालू बेटा कहाँ गए थे?', roman: 'Aloo kachaloo beta kahaan gaye the?', means: 'Little Potato, where had you gone?' },
  two: { hi: 'बैंगन की टोकरी में सो रहे थे।', roman: 'Baingan ki tokri mein so rahe the.', means: 'I was asleep in the basket of brinjals.' },
  three: { hi: 'बैंगन ने लात मारी, रो रहे थे।', roman: 'Baingan ne laat maari, ro rahe the.', means: 'A brinjal kicked me, and I was crying.' },
  four: { hi: 'मम्मी ने प्यार किया, हँस रहे थे।', roman: 'Mummy ne pyaar kiya, hans rahe the.', means: 'Mummy gave me a hug, and I was laughing!' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[.!]$/, '')} — ${l.means}` });

/** The page: a soft butter yellow, which the golden potatoes, the purple brinjals and the pink sari all stand clear of. */
const PAGE = '#fff0c2';
/** The paler round behind the stand. */
const GLOW = '#fffaea';

/**
 * The stand: its top is 0.5 m up, its middle 2.25 m in front of the child.
 * From a child's eye at 1.25 m the feet on it are then just above the bar of
 * words a teacher's flat screen has along its bottom, the tallest head is 15
 * degrees above eye level and the writing 22, and the basket at one end and
 * Mummy at the other are 36 degrees to either side.
 */
const STAND = { x: 0, y: 0.5, z: -2.25, wide: 1.85, deep: 0.7 };

/**
 * The step that says the whole poem, in each language it is said in: when each
 * of the four lines starts, when the kick lands (on "लात मारी"), and when the
 * dance starts, in seconds. Read off the pauses in each clip
 * (ffmpeg silencedetect): the same four Hindi lines take 11 seconds in the
 * Hindi clip, 14 in the English one and 20 in the Odia one.
 */
const VERSE = {
  hi: [2, 4.5, 7.1, 10.7, 7.75, 14],
  en: [2.3, 6.2, 9.9, 13, 11.2, 16.3],
  mr: [2.5, 5.4, 7.9, 10.6, 8.6, 14],
  or: [2.5, 7.9, 13.6, 18.5, 16.6, 23.2],
};

const STEPS = [
  { key: 'Hello', act: 'hello', say: { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: आलू कचालू।', en: 'Hello kids! Let\'s say a Hindi poem: Aloo kachaloo — Little Potato!' } },
  { key: 'Where', act: 'search', line: LINE.one },
  { key: 'Sleep', act: 'sleep', line: LINE.two },
  { key: 'Kick', act: 'kick', line: LINE.three },
  { key: 'Love', act: 'love', line: LINE.four },
  {
    key: 'Together', act: 'together', together: true,
    say: {
      hi: 'अब सब मिलकर बोलो! आलू कचालू बेटा कहाँ गए थे? बैंगन की टोकरी में सो रहे थे। बैंगन ने लात मारी, रो रहे थे। मम्मी ने प्यार किया, हँस रहे थे।',
      en: 'Now let\'s say it all together! Aloo kachaloo beta kahaan gaye the? Baingan ki tokri mein so rahe the. Baingan ne laat maari, ro rahe the. Mummy ne pyaar kiya, hans rahe the.',
    },
  },
  { key: 'Bye', act: 'bye', say: { hi: 'शाबाश बच्चो! टाटा, आलू कचालू!', en: 'Well done, kids! Bye-bye, Little Potato!' } },
];

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the poem "आलू कचालू" is played on: one soft butter yellow all round, overhead and underfoot, and nothing in it. The lesson stands one low oval stand in front of the child, a pale round of light behind it, ' +
    'and on the stand the basket of brinjals and the potato family. Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/kavitaaloo.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: it is kept for a little shine on the round bodies; a bright sky washes their colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff4e2', intensity: 1.25, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each body throws a short shadow back and to the right across the top of the stand.' },
  light: { sky: '#fffaf0', ground: '#f8deb0', intensity: 0.6 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -2.4', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within two metres of the stand, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#9a6a3a', strength: 0 } },
  ],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'alooPlay', build: 'aloonatak', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), stand: STAND.y, wide: STAND.wide, deep: STAND.deep, glow: GLOW, verse: Object.entries(VERSE).map(([lang, times]) => `${lang}:${times.join(' ')}`).join(';') },
  position: at(STAND.x, STAND.y, STAND.z),
};
const objects = [play];

for (const s of STEPS) {
  const say = s.say ?? lineSay(s.line);
  step(say, rhymeLength(say.hi, s.together ? 3500 : 2500), { show: [play.id] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "आलू कचालू बेटा कहाँ गए थे" as a little play on a plain butter-yellow page: one low stand close to the child, a basket of sleepy brinjals, Beta Aloo and Mummy Aloo, all drawn big (app/src/builders/aloonatak.js). ' +
    'Beta waves, yawns and hops into the basket; Mummy comes looking; she finds him asleep; the brinjal beside him stretches in its sleep and bumps him out, and he cries; Mummy hugs him and he laughs; the whole play again, then a dance; bye. ' +
    'The line being said is written over them in Hindi with its key word in colour. Said in Hindi in every language, with the meaning in English, Marathi and Odia. ' +
    'Words and layout come from tools/build/kavitaaloo.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
