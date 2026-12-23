#!/usr/bin/env node
/**
 * Lay the "My toys" lesson out as a small play with one toy child and his own
 * toy box, on one plain page.
 *
 *   node tools/build/mytoys.js     writes app/stages/khelpanna.json
 *                                  and app/lessons/evs-nur-my-toys.json
 *
 * The child pulls his toy box in; each toy hops out of it, big, as it is
 * named, and he plays with it at the very words that say so: the ball hits
 * the mat at each "bounce", the string is pulled and the top spins, the train
 * puffs at each "choo" and goes twice round him, the car zooms across and
 * back, five blocks make a tower, the teddy is hugged, the doll gets her cap,
 * the drum is beaten at each "dum", the balloon goes one step higher at each
 * "up", and the kite climbs to the top of the picture. The last step has all
 * ten in two rows, each lighting as it is named, and a hug for the teddy.
 * The play is app/src/builders/khilauna.js, the toys khilauna-toys.js, the
 * child khilauna-folk.js.
 *
 * `CUES` are the seconds these words begin in each language's clip, read off
 * the clips' own loudness and spectrum. If a clip is recorded again, measure
 * it again. Where a voice says a word more or fewer times than it is written,
 * the play follows the VOICE: the English clip says "bounce" and "dum" four
 * times, the Hindi and the Marathi say "up" four times, the Odia says the
 * ball's "tap" twice.
 *
 * The lesson was played in a toy shop until December 2026; the shop's builder
 * (app/src/builders/toyshop.js) and stage stay, another lesson draws from it.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), and are
 * what it has always said, so the clips still belong to them; Marathi and
 * Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-nur-my-toys';
const STAGE = 'khelpanna';

const font = await loadFont();
const tables = await loadTables();

/**
 * The play mat: its top 0.36 m up, its middle 2.65 m in front of the child.
 * From an eye at 1.25 m a toy near its front is seen whole above the bar of
 * words along the bottom of the teacher's flat screen.
 */
const STAND = { y: 0.36, z: -2.65, wide: 2.35, deep: 0.95 };

/** The steps: what is played, the name (a slash is a space), its Hindi, its colour, how long it stays up, what is said. */
const STEPS = [
  { act: 'hello', word: 'MY/TOYS', hindi: 'मेरे खिलौने', ink: '#c2185b', length: 7500, say: { en: 'Hello kids! These are my toys. Let us play!', hi: 'नमस्ते बच्चो! ये हैं मेरे खिलौने। चलो खेलें!' } },
  { act: 'ball', word: 'BALL', hindi: 'गेंद', ink: '#1565c0', length: 8500, say: { en: 'This is a ball. The ball goes bounce, bounce, bounce!', hi: 'यह गेंद है। गेंद टप, टप, टप उछलती है!' } },
  { act: 'top', word: 'TOP', hindi: 'लट्टू', ink: '#e0451a', length: 8500, say: { en: 'This is a top. The top spins round and round.', hi: 'यह लट्टू है। लट्टू गोल-गोल घूमता है।' } },
  { act: 'train', word: 'TRAIN', hindi: 'रेलगाड़ी', ink: '#1d8a3a', length: 10000, say: { en: 'This is a toy train. Choo choo! It goes round and round.', hi: 'यह खिलौना रेलगाड़ी है। छुक छुक! यह गोल-गोल चलती है।' } },
  { act: 'car', word: 'CAR', hindi: 'कार', ink: '#d3221f', length: 8500, say: { en: 'This is a toy car. The car runs fast.', hi: 'यह खिलौना कार है। कार तेज़ दौड़ती है।' } },
  { act: 'blocks', word: 'BLOCKS', hindi: 'ब्लॉक', ink: '#6a35c9', length: 8500, say: { en: 'These are blocks. We put one block on top of another.', hi: 'ये ब्लॉक हैं। हम एक ब्लॉक के ऊपर दूसरा ब्लॉक रखते हैं।' } },
  { act: 'teddy', word: 'TEDDY', hindi: 'टेडी भालू', ink: '#8a4b1f', length: 8500, say: { en: 'This is a teddy bear. It is soft and cuddly.', hi: 'यह टेडी भालू है। यह नरम और प्यारा है।' } },
  { act: 'doll', word: 'DOLL', hindi: 'गुड़िया', ink: '#d81b72', length: 8500, say: { en: 'This is a doll. The doll wears a pretty cap.', hi: 'यह गुड़िया है। गुड़िया ने प्यारी टोपी पहनी है।' } },
  { act: 'drum', word: 'DRUM', hindi: 'ड्रम', ink: '#1565c0', length: 8500, say: { en: 'This is a drum. Dum, dum, dum! We beat the drum.', hi: 'यह ड्रम है। ढम, ढम, ढम! हम ड्रम बजाते हैं।' } },
  { act: 'balloon', word: 'BALLOON', hindi: 'गुब्बारा', ink: '#d81f45', length: 8500, say: { en: 'This is a balloon. The balloon goes up, up, up!', hi: 'यह गुब्बारा है। गुब्बारा ऊपर, ऊपर, ऊपर जाता है!' } },
  { act: 'kite', word: 'KITE', hindi: 'पतंग', ink: '#1d8a3a', length: 8500, say: { en: 'This is a kite. The kite flies high in the sky.', hi: 'यह पतंग है। पतंग आसमान में ऊँची उड़ती है।' } },
  { act: 'all', length: 13000, say: { en: 'Ball, top, train, car, blocks, teddy, doll, drum, balloon and kite. I love my toys!', hi: 'गेंद, लट्टू, रेलगाड़ी, कार, ब्लॉक, टेडी, गुड़िया, ड्रम, गुब्बारा और पतंग। मुझे अपने खिलौने बहुत पसंद हैं!' } },
];

/**
 * Step by step, the seconds that matter:
 *   hello [hello, my toys, let us play]   ball [name, each bounce]   top [name, spins]
 *   train [name, choo, choo, round]       car [name, runs]           blocks [name, five beats]
 *   teddy [name, soft, cuddly]            doll [name, wears, cap]    drum [name, each dum, we beat]
 *   balloon [name, each up]               kite [name, flies, high]   all [ten names, I love]
 */
const CUES = {
  en: [
    [0.45, 1.75, 2.58], [0.92, 2.17, 2.75, 3.35, 4.0], [1.08, 2.47], [1.28, 1.95, 2.2, 3.25], [1.28, 2.35], [0.93, 2.4, 2.95, 3.42, 3.95, 4.5],
    [1.12, 2.62, 3.25], [1.02, 2.48, 3.48], [1.0, 1.6, 2.1, 2.53, 3.06, 3.68], [1.03, 2.6, 3.2, 3.38], [1.02, 2.45, 2.92],
    [0.42, 1.18, 1.85, 2.55, 3.05, 3.77, 4.18, 4.78, 5.33, 5.95, 6.85],
  ],
  hi: [
    [0.3, 2.0, 3.52], [0.6, 2.54, 3.16, 3.73], [0.55, 2.05], [1.45, 2.85, 3.14, 4.7], [1.48, 2.78], [0.58, 2.05, 2.6, 3.1, 3.62, 4.15],
    [0.58, 2.02, 2.8], [0.65, 2.5, 3.36], [0.55, 1.64, 2.14, 2.97, 4.2], [0.5, 2.25, 3.0, 3.67, 4.27], [0.55, 2.0, 3.1],
    [0.3, 1.48, 2.5, 3.5, 4.03, 4.58, 5.3, 6.55, 7.42, 8.18, 8.95],
  ],
  mr: [
    [0.2, 2.65, 3.98], [0.47, 2.26, 2.97, 3.68], [0.42, 2.25], [1.08, 2.68, 3.0, 3.72], [1.05, 2.58], [0.6, 2.8, 3.45, 4.28, 4.88, 5.4],
    [0.47, 2.3, 3.35], [0.55, 3.3, 4.15], [0.66, 1.88, 2.7, 3.62, 4.75], [0.5, 1.9, 2.55, 3.4, 3.98], [0.5, 2.3, 3.12],
    [0.3, 1.07, 2.02, 3.12, 3.95, 4.85, 5.5, 6.45, 7.25, 8.12, 9.0],
  ],
  or: [
    [0.33, 3.17, 4.42], [1.1, 1.62, 2.36], [0.7, 1.75], [1.2, 2.24, 2.54, 3.4], [1.4, 2.1], [1.27, 2.5, 3.1, 3.75, 4.5, 5.25],
    [0.76, 2.15, 3.12], [0.74, 1.95, 2.72], [0.8, 1.45, 2.4, 3.3, 4.12], [0.65, 2.17, 3.0, 3.78], [0.65, 2.1, 2.85],
    [0.33, 0.97, 1.65, 2.73, 3.48, 4.2, 5.05, 5.97, 6.42, 7.3, 8.2],
  ],
};

/** How wide a word is for each metre its letters are tall. */
const wide = (text) => Math.round(1000 / letterHeight(font, text, Infinity, 1)) / 1000;
const widths = (word) => `${word} ${word.split('/').map(wide).join('/')}`;

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the toys are played with on (खेल पन्ना): one soft sky colour all round, overhead and underfoot, and nothing in it. The lesson stands one low round play mat in front of the child with a pale round of light behind it (app/src/builders/khilauna.js). ' +
    'WRITTEN BY tools/build/mytoys.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: it is kept for a little shine on the letters and the toys; a bright sky washes the colours out.' },
  sun: { position: '-4 8 6.5', color: '#fff4e2', intensity: 1.15, _comment: 'To the child\'s left, in front of the mat and above it: faces and toys are in the light, and each throws a short shadow back and to the right. When the ball or the balloon goes up, its shadow stays on the mat.' },
  light: { sky: '#fffdf8', ground: '#e6e4dc', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: '0 0 -2.5', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#d3ecfb', shade: '#5a7a94', strength: 0 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ---------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const named = STEPS.filter((s) => s.word);
const play = {
  id: 'toyPlay', build: 'khilauna', contact: false,
  params: {
    acts: STEPS.map((s) => s.act).join(' '),
    words: named.map((s) => widths(s.word)).join('|'),
    hindi: named.map((s) => s.hindi).join('|'),
    inks: named.map((s) => s.ink).join(' '),
    cues: Object.entries(CUES).map(([lang, all]) => `${lang}:${all.map((one) => one.join(' ')).join('|')}`).join(';'),
    stand: STAND.y, wide: STAND.wide, deep: STAND.deep,
  },
  position: at(0, STAND.y, STAND.z),
};
for (const s of STEPS) step(s.say, s.length, { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'My toys, as a small play on a plain page (app/src/builders/khilauna.js): one toy child and his own toy box on one round play mat. ' +
    'He pulls the box in and waves, its lid opens and ten toys peep up. Then each toy hops out, big, as it is named, and he plays with it at the words that say so: the ball hits the mat at each "bounce"; he pulls the string and the top spins; the train puffs at each "choo" and goes twice round him; he pushes the car and it zooms across and back; he sets five blocks one on another; he hugs the teddy; he puts a pretty cap on the doll; he beats the drum at each "dum"; the balloon goes one step higher at each "up"; the kite climbs on its string to the top of the picture. ' +
    'On the last step all ten stand in two rows, each lights and hops as it is named, and at "I love my toys!" the teddy jumps into his arms. ' +
    'Each name stands on the right in solid letters with its Hindi on a card, always in the same place. When each word is said, in each language, is `cues`. ' +
    'Covers the sheet\'s Nursery EVS "My toys". The words said are what the lesson has always said, so the clips are the old ones. Words, times and layout come from tools/build/mytoys.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
