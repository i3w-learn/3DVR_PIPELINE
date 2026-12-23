#!/usr/bin/env node
/**
 * Lay the "birds and their nests" lesson out as a little play on one plain page.
 *
 *   node tools/build/birdnests.js     writes app/stages/ghonslamanch.json
 *                                     and app/lessons/gk-ukg-birds-nests.json
 *
 * Sheet topic UKG G.K. "Birds and their nests". One soft sky colour all round,
 * one low stand close to the child with a pale round of light behind it. Each
 * step brings only the one place its bird nests in, and the bird BUILDS there:
 *   hello       the child walks along; seven birds fly in and land;
 *   nest        a cup nest; the bird settles in it, lifts, and there are three eggs;
 *   sparrow     peeps out of a hole in a brick wall; fetches a twig, then straw;
 *   crow        carries sticks up a tall tree, load after load; caws;
 *   weaver      weaves a ring, a ball and a long tube of grass; it swings from the branch;
 *   woodpecker  strikes at each "tap", chips fly, the hole deepens; it looks out of it;
 *   tailorbird  sews two leaves into a cup, stitch by stitch; fills it with fluff; sits;
 *   pigeon      lands on the ledge of an old building, lays a few twigs, turns, sits, coos;
 *   eagle       brings branches to a huge nest on a cliff; the little cup nest beside it;
 *   chicks      the eggs crack, three chicks come out, the mother feeds each in turn;
 *   bye         all seven nests, each bird at home; the child looks, hands behind, and waves.
 *
 * All of that is drawn and acted in app/src/builders/ghonsla.js (the birds and
 * the child: ghonsla-birds.js), with the moment of every word in each language.
 * Only the names, the page and the order of things are here.
 *
 * It was a walk along a rocky path (stage chattanpath, nestlife.js, nest-plan.js,
 * all left in place), where the birds were small and far off in a busy village.
 *
 * The spoken lines are the recorded ones, word for word; Marathi and Odia come
 * from raw/translations/. A step keeps the length `content:timing` gave it.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-ukg-birds-nests';
const STAGE = 'ghonslamanch';

const round = (v) => Number(v.toFixed(3));

/* ------------------------------------------------------------- the page -- */

const PAGE = '#c4e6f8';
const stage = {
  id: STAGE,
  _comment:
    'The page "Birds and their nests" is played on (tools/build/birdnests.js): one soft sky colour all round, one low oval stand two metres in front of the child, and a pale round of light behind it. ' +
    'Each step stands on it the one place its bird nests in. WRITTEN BY tools/build/birdnests.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.32 },
  sun: { position: '-3 8 7', color: '#fff4e2', intensity: 1.5, _comment: 'Behind the child and to the left: the faces are in the light, and the shadows fall back and to the right.' },
  light: { sky: '#ffffff', ground: '#ffe2b8', intensity: 0.36 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0.4 0 -2.2', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, floor: 0.1, strength: 0 }, _comment: 'A tiny floor: a wide one, though unseen, would cut the round of light behind the stand.' },
    { id: 'nestGround', build: 'nestground', position: at(0.35, 0, -2.35), contact: false, castShadow: false },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------------ the names -- */

/**
 * Where a name stands: up on the left of the page, clear of the set, in the
 * same place and the same letter height on every step; the Hindi under it.
 * The height is what lets the longest name (WOODPECKER) fit in `widest`.
 */
const NAME = { x: -1.36, y: 2.0, z: -2.6, widest: 2.0, hindi: 1.6, line: 0.34 };
const INK = '#cf3a1b', HINDI = '#2b3350';

const STEPS = [
  { act: 'hello', key: 'Title', word: 'NESTS', hindi: 'घोंसले', length: 11000, say: { en: 'Hello kids! Let us walk along the path and see where birds make their homes.', hi: 'नमस्ते बच्चो! चलो रास्ते पर चलें और देखें कि पक्षी अपना घर कहाँ बनाते हैं।' } },
  { act: 'nest', key: 'Nest', word: 'NEST', hindi: 'घोंसला', length: 9000, say: { en: 'This is a nest. A nest is a bird\'s home. Birds lay their eggs in it.', hi: 'यह घोंसला है। घोंसला पक्षी का घर है। पक्षी इसमें अंडे देते हैं।' } },
  { act: 'sparrow', key: 'Sparrow', word: 'SPARROW', hindi: 'गौरैया', sound: 'sparrow.mp3', length: 14452, say: { en: 'The sparrow makes its nest in a hole in the wall. It brings twigs and straw.', hi: 'गौरैया दीवार के छेद में घोंसला बनाती है। वह तिनके लाती है।' } },
  { act: 'crow', key: 'Crow', word: 'CROW', hindi: 'कौआ', sound: 'crow.mp3', length: 15773, say: { en: 'The crow makes its nest of sticks, high up in a tree.', hi: 'कौआ पेड़ पर ऊँचाई पर लकड़ियों से घोंसला बनाता है।' } },
  { act: 'weaver', key: 'Weaver', word: 'WEAVER BIRD', hindi: 'बया', length: 16442, say: { en: 'The weaver bird weaves a long nest of grass. It hangs from a branch.', hi: 'बया घास से लंबा घोंसला बुनती है। यह डाल से लटकता है।' } },
  { act: 'woodpecker', key: 'Woodpecker', word: 'WOODPECKER', hindi: 'कठफोड़वा', length: 16500, say: { en: 'The woodpecker pecks a hole in a tree. Tap, tap, tap! The hole is its nest.', hi: 'कठफोड़वा पेड़ में छेद करता है। ठक, ठक, ठक! यह छेद उसका घोंसला है।' } },
  { act: 'tailorbird', key: 'Tailor', word: 'TAILORBIRD', hindi: 'दर्जिन चिड़िया', length: 15574, say: { en: 'The tailorbird sews leaves together with its beak, to make its nest.', hi: 'दर्जिन चिड़िया अपनी चोंच से पत्तों को सिलकर घोंसला बनाती है।' } },
  { act: 'pigeon', key: 'Pigeon', word: 'PIGEON', hindi: 'कबूतर', sound: 'pigeon.mp3', length: 15639, say: { en: 'The pigeon makes its nest on a ledge of an old building.', hi: 'कबूतर पुरानी इमारत की मुँडेर पर घोंसला बनाता है।' } },
  { act: 'eagle', key: 'Eagle', word: 'EAGLE', hindi: 'चील', length: 18218, say: { en: 'The eagle makes a very big nest, high up on a cliff.', hi: 'चील ऊँची चट्टान पर बहुत बड़ा घोंसला बनाती है।' } },
  { act: 'chicks', key: 'Chicks', word: 'CHICKS', hindi: 'चूज़े', length: 14494, say: { en: 'Baby birds come out of the eggs. The mother bird brings them food.', hi: 'अंडों से छोटे बच्चे निकलते हैं। माँ चिड़िया उनके लिए खाना लाती है।' } },
  { act: 'bye', key: 'Title', word: 'NESTS', hindi: 'घोंसले', length: 9000, say: { en: 'Birds work hard to make their nests. Never break a bird\'s nest!', hi: 'पक्षी मेहनत से घोंसला बनाते हैं। कभी किसी का घोंसला मत तोड़ना!' } },
];

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** Metres wide for each metre of letter height. The letters have no space among them, so two words are two sets of letters. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
const GAP = 0.42;
const widthOf = (word) => { const parts = word.split(' '); return parts.reduce((sum, one) => sum + wide(one), 0) + GAP * (parts.length - 1); };
const HEIGHT = Math.floor((NAME.widest / Math.max(...STEPS.map((s) => widthOf(s.word)))) * 1000) / 1000;

const made = new Map();
function name({ key, word, hindi }) {
  if (made.has(key)) return made.get(key);
  const parts = word.split(' ');
  let left = NAME.x - (widthOf(word) * HEIGHT) / 2;
  const all = parts.map((text, i) => {
    const w = wide(text) * HEIGHT, middle = left + w / 2;
    left += w + GAP * HEIGHT;
    return {
      id: `word${key}${parts.length > 1 ? i + 1 : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: HEIGHT, depth: 0.03, drop: 0, color: INK, float: false, shadow: false, halo: 0, spacing: SPACING },
      position: at(round(middle), NAME.y, NAME.z),
    };
  });
  all.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    // A space at each end: the card would else clip the edge of a word.
    params: { char: ` ${hindi} `, height: NAME.line, ink: HINDI, bare: true },
    position: at(NAME.x, NAME.hindi, NAME.z),
  });
  objects.push(...all);
  made.set(key, all.map((o) => o.id));
  return made.get(key);
}

for (const s of STEPS) {
  const act = { id: `act${s.act[0].toUpperCase()}${s.act.slice(1)}`, build: 'ghonsla', contact: false, params: { act: s.act }, position: '0 0 0', ...(s.sound ? { sound: s.sound } : {}) };
  objects.push(act);
  step(s.say, s.length, { show: [...name(s), act.id] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Birds and their nests, as a little play on one plain sky-coloured page: each bird builds its own nest in front of the child. NESTS (seven birds fly in), NEST (a cup nest, a bird at home in it, three eggs), SPARROW (a hole in a brick wall, a twig, then straw), CROW (sticks, high in a tree), WEAVER BIRD (a long nest of grass woven loop by loop, hanging from a branch), ' +
    'WOODPECKER (a hole pecked in a trunk, a strike at each "tap"), TAILORBIRD (two leaves sewn into a cup), PIGEON (a few twigs on the ledge of an old building), EAGLE (a huge nest on a cliff, the little cup nest beside it), CHICKS (the eggs crack, the mother feeds three chicks) and NESTS (all seven at home). ' +
    'Sheet topic UKG G.K. "Birds and their nests". The birds, the nests and the acts are built from numbers: app/src/builders/ghonsla.js and ghonsla-birds.js, which also hold the moment of each word in each language. The names, the page and the order come from tools/build/birdnests.js.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; letters ${HEIGHT} m tall`);
