#!/usr/bin/env node
/**
 * Lay out the Hindi poem "आलू कचालू बेटा कहाँ गए थे" in a vegetable mandi,
 * and write its place.
 *
 *   node tools/build/kavitaaloo.js
 *     writes app/stages/sabzimandi.json and app/lessons/hin-nur-kavita-aloo.json
 *
 * The rhyme pattern (tools/lib/rhyme.js), as in kavitahathi.js: greeting,
 * one line of the poem a step, the key word in solid letters (in English:
 * the 3D letters have no Hindi vowel signs), the line on a caption card, the
 * word in Hindi on a small card; then the whole poem together. Said in Hindi
 * in every language; the English, Marathi and Odia clips add the meaning.
 *
 * The place (app/stages/sabzimandi.json): a wholesale vegetable market under
 * a tin roof on steel posts, a concrete floor, heaps of potatoes, onions,
 * tomatoes, brinjals and carrots on jute sacks, carts and a weighing table;
 * the town's houses beyond the open sides. No grass.
 *
 * What happens (all of it `aloolife`, app/src/builders/kavitatwo.js, on a
 * wooden crate right in front of the child): Mummy Aloo, a big potato with a
 * bindi and a pink sari, looks all round for her son (POTATO); Beta Aloo is
 * fast asleep in the basket of brinjals, Zs rising over him (SLEEP); the
 * brinjal next to him kicks, he flies out onto the crate and cries (KICK);
 * Mummy comes and hugs him, hearts float up, and he laughs (LOVE). Nobody is
 * hurt.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-nur-kavita-aloo';
const STAGE = 'sabzimandi';

const LINE = {
  one: { hi: 'आलू कचालू बेटा कहाँ गए थे?', roman: 'Aloo kachaloo beta kahaan gaye the?', means: 'Little Potato, where had you gone?' },
  two: { hi: 'बैंगन की टोकरी में सो रहे थे।', roman: 'Baingan ki tokri mein so rahe the.', means: 'I was asleep in the basket of brinjals.' },
  three: { hi: 'बैंगन ने लात मारी, रो रहे थे।', roman: 'Baingan ne laat maari, ro rahe the.', means: 'A brinjal kicked me, and I was crying.' },
  four: { hi: 'मम्मी ने प्यार किया, हँस रहे थे।', roman: 'Mummy ne pyaar kiya, hans rahe the.', means: 'Mummy gave me a hug, and I was laughing!' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[.!]$/, '')} — ${l.means}` });

/** The crate the potatoes are on, right in front; its top is at CRATE.y. */
const CRATE = { x: 0, y: 0.55, z: -2.45 };
/** The family is drawn a quarter bigger than life-size toys would be, so a child sees their faces from where they stand. */
const SCALE = 1.3;
/** The words: over the crate, high enough to be clear of Mummy's head. */
const ROW = { x: 0, word: { y: 2.75, z: -3.7 }, caption: { y: 2.23, z: -3.6 }, hindi: { y: 1.85, z: -3.55 } };

const STEPS = [
  {
    key: 'Hello', title: true, act: 'hello',
    say: { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: आलू कचालू।', en: 'Hello kids! Let\'s say a Hindi poem: Aloo kachaloo — Little Potato!' },
  },
  { key: 'Potato', word: 'POTATO', hindi: 'आलू', ink: '#c9772a', side: '#6e3d10', line: LINE.one, act: 'search' },
  { key: 'Sleep', word: 'SLEEP', hindi: 'सो रहे थे', ink: '#3f7fe8', side: '#1b3f8a', line: LINE.two, act: 'sleep' },
  { key: 'Kick', word: 'KICK', hindi: 'लात', ink: '#b06bd6', side: '#5a2470', line: LINE.three, act: 'kick' },
  { key: 'Love', word: 'LOVE', hindi: 'प्यार', ink: '#ff6f91', side: '#b02a50', line: LINE.four, act: 'love' },
  {
    key: 'Together', together: true, act: 'happy',
    say: {
      hi: 'अब सब मिलकर बोलो! आलू कचालू बेटा कहाँ गए थे? बैंगन की टोकरी में सो रहे थे। बैंगन ने लात मारी, रो रहे थे। मम्मी ने प्यार किया, हँस रहे थे।',
      en: 'Now let\'s say it all together! Aloo kachaloo beta kahaan gaye the? Baingan ki tokri mein so rahe the. Baingan ne laat maari, ro rahe the. Mummy ne pyaar kiya, hans rahe the.',
    },
  },
  {
    key: 'Bye', word: 'BYE', hindi: 'टाटा', ink: '#f2a900', side: '#8a5a00', captionText: 'टाटा, आलू कचालू!', act: 'bye',
    say: { hi: 'शाबाश बच्चो! टाटा, आलू कचालू!', en: 'Well done, kids! Bye-bye, Little Potato!' },
  },
];

/* ----------------------------------------------------------- the place -- */

const heap = (kind, x, z, size, seed) => ({ build: 'sabziheap', position: at(x, 0.03, z), contact: false, params: { kind, size, seed } });

const stage = {
  id: STAGE,
  _comment:
    'A wholesale vegetable market (सब्ज़ी मंडी) in the morning, for the poem "आलू कचालू". The child stands under a tin roof on steel posts, on a concrete floor; in front, a wooden crate with the basket of brinjals and the potato family; ' +
    'round about, heaps of potatoes, onions, tomatoes, brinjals and carrots on jute sacks, sacks stacked up, carts and a weighing table; beyond the open sides, the town\'s houses and flats. No grass. ' +
    'The sun is low on the child\'s right and comes in under the roof, so the crate and the heaps throw long shadows to the left. WRITTEN BY tools/build/kavitaaloo.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, turn: 160 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: { position: '12 6.5 -2', color: '#fff0d6', intensity: 2.3, _comment: 'Low on the child\'s right, under the edge of the roof: long shadows to the left.' },
  light: { sky: '#e6ebee', ground: '#9c958a', intensity: 0.3 },
  fog: { color: '#dcdcd6', near: 34, far: 120 },
  shadows: true,
  shadow: { extent: 12, mapSize: 3072, centre: '0 0 -3', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props: [
    { build: 'mandished', position: '0 0 -2.5', contact: false, params: { width: 16, depth: 11, height: 6.4, bays: 4 } },  // a high roof: its ribbed tin ends above the key word, which is read against the open sky beyond
    // The heaps, on both sides and behind the crate.
    heap('potato', -2.6, -4.2, 1.5, 1), heap('onion', -4.4, -3.4, 1.3, 2), heap('tomato', 2.8, -4.6, 1.2, 3),
    heap('brinjal', 4.4, -3.2, 1.2, 4), heap('potato', -1.3, -6.2, 1.4, 6),
    // And behind the child.
    heap('onion', -2.4, 3.4, 1.4, 7), heap('potato', 2.2, 3.8, 1.5, 8), heap('tomato', -0.2, 5.2, 1.1, 9),
    { model: 'realfruitcart', position: '5 0.03 4.5', rotation: '0 200 0', castShadow: false, contact: false },
    { model: 'realvegrack', position: '-6.2 0.03 -5.5', rotation: '0 40 0', castShadow: false, contact: false },
    { model: 'realfruitcart', position: '6.4 0.03 -6.2', rotation: '0 -30 0', contact: false },
    { model: 'realwoodtable', position: '5.2 0.03 -1.0', rotation: '0 -80 0', contact: false },
    { model: 'realplasticchair', position: '-5.6 0.03 -1.2', rotation: '0 60 0', contact: false },
    // The town beyond.
    { model: 'realshophouse', position: '-14 0 -16', rotation: '0 20 0', contact: false },
    { model: 'realbrickshop', position: '2 0 -18', rotation: '0 0 0', contact: false },
    { model: 'realoldhouse', position: '14 0 -14', rotation: '0 -30 0', contact: false },
    { model: 'realflatsfive', position: '-22 0 2', rotation: '0 80 0', castShadow: false, contact: false },
    { model: 'realflatsfive', position: '22 0 -2', rotation: '0 -90 0', castShadow: false, contact: false },
    { model: 'realflatsfive', position: '0 0 20', rotation: '0 180 0', castShadow: false, contact: false },
    { model: 'realauto', position: '-9 0 -9', rotation: '0 70 0', castShadow: false, contact: false },
  ],
};

const BUDGET = {
  distinctProps: 12,
  triangles: 200000,
  drawCalls: 140,
  why:
    'A mandi is a tin shed, heaps and baskets: the shed, the heaps (one shape drawn many times), the crate, the basket, the brinjals and the potato family are drawn in code; ' +
    'the models are a rack, a cart, a table, a chair, a few houses, and an auto. Measured in the browser (19 December 2026), shadows included, the busiest step draws about 142,000 triangles.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

const family = {
  id: 'alooFamily', build: 'aloolife', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), crate: CRATE.y / SCALE },
  position: at(CRATE.x, CRATE.y, CRATE.z),
  scale: `${SCALE} ${SCALE} ${SCALE}`,
};
objects.push(family);

// Two small lamps in front of the cards: under the roof the cards are in shade and came out grey.
const lamps = [-0.95, 0.95].map((x, i) => ({
  id: `cardLamp${i + 1}`, build: 'cardlamp', contact: false, castShadow: false,
  params: { intensity: 3, reach: 2.4 },
  position: at(x, 2.3, -2.85),
}));
objects.push(...lamps);

const title = [
  ...keyWord(font, 'wordTitle', 'POTATO', '#c9772a', { x: ROW.x, y: ROW.word.y, z: ROW.word.z, side: '#6e3d10', widest: 3 }),
  caption('captionTitle', 'आलू कचालू', ROW.x, ROW.caption.y, ROW.caption.z, 0.34),
  hindiCard('hindiTitle', 'आलू', ROW.x, ROW.hindi.y, ROW.hindi.z),
];
objects.push(...title);

const verse = [LINE.one, LINE.two, LINE.three, LINE.four].map((l, i) =>
  caption(`captionVerse${i + 1}`, l.hi, ROW.x, 2.95 - i * 0.36, -3.6, 0.26));
objects.push(...verse);

for (const s of STEPS) {
  const shown = [family, ...lamps];
  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { x: ROW.x, y: ROW.word.y, z: ROW.word.z, side: s.side, widest: 3 }),
      caption(`caption${s.key}`, s.captionText ?? s.line.hi, ROW.x, ROW.caption.y, ROW.caption.z, 0.3),
      hindiCard(`hindi${s.key}`, s.hindi, ROW.x, ROW.hindi.y, ROW.hindi.z),
    ];
    objects.push(...named);
    shown.push(...named);
  }
  const say = s.say ?? lineSay(s.line);
  step(say, rhymeLength(say.hi, s.together ? 3500 : 2500), { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "आलू कचालू बेटा कहाँ गए थे", a line a step, in a vegetable mandi. On a crate in front of the child, Mummy Aloo looks all round for her son (POTATO); Beta Aloo is asleep in the basket of brinjals (SLEEP); ' +
    'a brinjal kicks him out and he cries (KICK); Mummy hugs him and he laughs (LOVE); together; bye. ' +
    'Key words are in English in the solid letters (the 3D letters have no Hindi vowel signs), in Hindi on the cards. Said in Hindi in every language, with the meaning in English, Marathi and Odia. ' +
    'Words and layout come from tools/build/kavitaaloo.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; app/stages/${STAGE}.json`);
