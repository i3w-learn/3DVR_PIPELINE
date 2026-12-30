#!/usr/bin/env node
/**
 * Lay out the "things that fly" lesson as a little play in a plain sky.
 *
 *   node tools/build/thingsthatfly.js
 *       writes app/stages/flysky.json and app/lessons/gk-lkg-things-that-fly.json
 *
 * ## One page of sky
 *
 * The lesson was first told on a sea front: a wall, the sea, a city's towers,
 * palms and a snack cart, with a library eagle forty pixels wide over them.
 * A child asked "what flies?" must find the thing that flies first and
 * everything else after. So the place is one page of light blue (`studio`)
 * with three soft clouds, and close to the child a thin ribbon of grass,
 * 0.45 m up and two to three metres off, with a sister, her little brother
 * and three flowers on it. Nothing else is in the world.
 *
 * All of it, and everything the lesson names, is drawn by `udaan`
 * (app/src/builders/udaan.js). Each thing comes in BIG, in the middle of the
 * sky, and does what its line says as the line says it:
 *
 *   BIRD        beats its wings slowly, big and side on, then flies off
 *   BUTTERFLY   goes from flower to flower to flower
 *   KITE        the wind blows, the grass leans, the kite climbs and tugs
 *   AEROPLANE   faces at its windows; it flies slowly far, far away, in sight
 *   HELICOPTER  hovers, its blades going round and round; the pilot waves
 *   BALLOON     its flame puffs and it goes up, up, up
 *   ROCKET      3, 2, 1 on its pad, whoosh, and the page turns to space
 *   NO          an elephant flaps its ears, jumps a hand high, plops, shrugs
 *               and walks away
 *
 * and then stays, small and high, so the sky fills up as the lesson goes. At
 * the end the bird, the kite, the aeroplane and the balloon come down again
 * one by one as they are named. The child is not moved: no step has a `stand`.
 *
 * ## The names
 *
 * One name a step, always in the same place: low in the middle, just over
 * the grass, where nothing that flies ever goes. Solid letters that stand
 * still, all the same height, and the Hindi under them, big and in the same
 * colour (`udaan-hindi` in udaan.js).
 *
 * The lesson's words are written HERE, in English and Hindi; Marathi and Odia
 * come from raw/translations/. They are what the lesson has always said, so
 * the clips are the old ones. A clip is named after its step, so adding or
 * moving a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, SPACING, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-lkg-things-that-fly';
const STAGE = 'flysky';

/** The page at eye level: the same blue `udaan` paints the low part of its sky. */
const PAGE = '#d4eeff';

const font = await loadFont();
const tables = await loadTables();
const r3 = (n) => Math.round(n * 1000) / 1000;

/**
 * A name: the room for its Hindi (`card` high, `headline` the line its letters
 * hang from, `hindi` the size of the type) begins 0.695 m up and it is 3.25 m off, a hand behind
 * the back edge of the grass, so from a child's eye at 1.25 m it sits just
 * under eye level, between the children on the left and the flowers on the
 * right. Every name's letters are `letters` tall: the tallest at which the
 * longest word of the lesson, HELICOPTER, fits in the `widest` there is room
 * for. The lesson's own name is three words, and is set in two rows.
 */
const NAME = { x: 0.06, letters: 0.23, card: 0.2, gap: 0.07, foot: 0.695, hindi: 0.27, headline: 0.825, z: -3.25, widest: 2.36 };
/** The room between two words of a name, in letter heights: the solid letters have no space. */
const GAP = 0.5;

/** How wide a word is for each metre its letters are tall. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
const across = (words) => (words.reduce((sum, w) => sum + wide(w), 0) + GAP * (words.length - 1)) * NAME.letters;

/** A part to play that only waits, then pops up: a name comes when the voice says it. */
const popAt = (spot, t) => ({
  exact: true,
  path: [
    { t: 0, at: spot, size: 0.001 },
    { t: Math.max(0.05, t), at: spot, size: 0.001 },
    { t: t + 0.22, at: spot, size: 1.1 },
    { t: t + 0.4, at: spot, size: 1, stop: true },
  ],
});

/**
 * The ten steps: what the play does (`act`), what is said, and the name
 * under it with the second it comes at. "NO" waits for the answer.
 */
const STEPS = [
  {
    key: 'Title', act: 'hello', length: 8000,
    say: { en: 'Hello kids! Today we will see things that fly in the sky.', hi: 'नमस्ते बच्चो! आज हम आसमान में उड़ने वाली चीज़ें देखेंगे।' },
    name: { rows: [['THINGS', 'THAT'], ['FLY']], hindi: 'उड़ने वाली चीज़ें', color: '#d6337a', comes: 0.5 },
  },
  {
    key: 'Bird', act: 'bird', length: 8500,
    say: { en: 'This is a bird. A bird flies with its wings.', hi: 'यह पक्षी है। पक्षी अपने पंखों से उड़ता है।' },
    name: { rows: [['BIRD']], hindi: 'पक्षी', color: '#ef5a2b', comes: 0.8 },
  },
  {
    key: 'Butterfly', act: 'butterfly', length: 8500,
    say: { en: 'This is a butterfly. It flies from flower to flower.', hi: 'यह तितली है। तितली फूल-फूल पर उड़ती है।' },
    name: { rows: [['BUTTERFLY']], hindi: 'तितली', color: '#8f45e6', comes: 0.8 },
  },
  {
    key: 'Kite', act: 'kite', length: 8500,
    say: { en: 'This is a kite. The wind makes the kite fly high.', hi: 'यह पतंग है। हवा से पतंग ऊँची उड़ती है।' },
    name: { rows: [['KITE']], hindi: 'पतंग', color: '#e23b3b', comes: 0.8 },
  },
  {
    key: 'Plane', act: 'plane', length: 10000,
    say: { en: 'This is an aeroplane. It flies people far, far away.', hi: 'यह हवाई जहाज़ है। यह लोगों को दूर-दूर ले जाता है।' },
    name: { rows: [['AEROPLANE']], hindi: 'हवाई जहाज़', color: '#2a5fd0', comes: 0.9 },
  },
  {
    key: 'Heli', act: 'heli', length: 11000,
    say: { en: 'This is a helicopter. Its blades go round and round.', hi: 'यह हेलीकॉप्टर है। इसके पंखे गोल-गोल घूमते हैं।' },
    name: { rows: [['HELICOPTER']], hindi: 'हेलीकॉप्टर', color: '#e07b00', comes: 0.9 },
  },
  {
    key: 'Balloon', act: 'balloon', length: 8500,
    say: { en: 'This is a hot air balloon. It goes up, up, up!', hi: 'यह गर्म हवा का गुब्बारा है। यह ऊपर, ऊपर, ऊपर जाता है!' },
    name: { rows: [['BALLOON']], hindi: 'गुब्बारा', color: '#d83a6a', comes: 1.2 },
  },
  {
    key: 'Rocket', act: 'rocket', length: 12000,
    say: { en: 'This is a rocket. Three, two, one, whoosh! It goes up into space.', hi: 'यह रॉकेट है। तीन, दो, एक, ज़ूम! यह अंतरिक्ष में जाता है।' },
    name: { rows: [['ROCKET']], hindi: 'रॉकेट', color: '#ff7a4d', comes: 0.7 },
  },
  {
    key: 'No', act: 'no', length: 9500,
    say: { en: 'Can an elephant fly? No! An elephant cannot fly. It walks.', hi: 'क्या हाथी उड़ सकता है? नहीं! हाथी उड़ नहीं सकता। वह चलता है।' },
    name: { rows: [['NO']], hindi: 'नहीं', color: '#e23b3b', comes: 2.0 },
  },
  {
    key: 'Last', act: 'last', length: 9000,
    say: { en: 'Birds, kites, aeroplanes and balloons. So many things fly in the sky!', hi: 'पक्षी, पतंग, हवाई जहाज़ और गुब्बारे। आसमान में कितनी चीज़ें उड़ती हैं!' },
    name: { rows: [['THINGS', 'THAT'], ['FLY']], hindi: 'उड़ने वाली चीज़ें', color: '#d6337a', comes: 3.5 },
  },
];

/** A name: each row's words in solid letters side by side, the last row lowest, the Hindi on its card under them, in the one place names have. */
function named(key, { rows, hindi, color, comes }) {
  const made = [];
  rows.forEach((words, row) => {
    if (across(words) > NAME.widest) throw new Error(`${words.join(' ')} is ${r3(across(words))} m wide, and a name has ${NAME.widest} m`);
    const y = r3(NAME.foot + NAME.card + NAME.gap + (rows.length - 1 - row) * (NAME.letters + NAME.gap));
    let left = NAME.x - across(words) / 2;
    words.forEach((word) => {
      const mid = r3(left + (wide(word) * NAME.letters) / 2);
      made.push({
        id: `word${key}${rows.flat().length > 1 ? 'ABC'[made.length] : ''}`, build: 'letter3d', contact: false, castShadow: false,
        params: { char: word, height: NAME.letters, depth: r3(NAME.letters * 0.14), drop: 0, color, float: false, shadow: false, spacing: SPACING },
        position: at(mid, y, NAME.z),
        perform: popAt([mid, y, NAME.z], r3(comes + row * 0.18)),
      });
      left += (wide(word) + GAP) * NAME.letters;
    });
  });
  made.push({
    id: `hindi${key}`, build: 'udaan-hindi', contact: false, castShadow: false,
    params: { text: hindi, size: NAME.hindi, color },
    position: at(NAME.x, NAME.headline, NAME.z),
    perform: popAt([NAME.x, NAME.headline, NAME.z], r3(comes + 0.25 + (rows.length - 1) * 0.18)),
  });
  return made;
}

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page "things that fly" is played on: one light blue all round, overhead and underfoot, and nothing in it (app/src/builders/studio.js). ' +
    'The lesson draws the rest itself (app/src/builders/udaan.js): three soft clouds, a thin ribbon of grass close to the child with a sister, her brother and three flowers on it, and each thing that flies as it is named. ' +
    'When the rocket goes, the page turns the deep blue of space for the rest of that step. ' +
    'The child is not moved. The sun is on the child\'s left and a little behind them, so every face is in the light and a short shadow falls back and to the right across the grass. ' +
    'WRITTEN BY tools/build/thingsthatfly.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: it is kept for a little shine on round things; the page is all that is seen.' },
  sun: { position: '-4.5 8 6.5', color: '#fff4e2', intensity: 1.25 },
  light: { sky: '#fffaf0', ground: '#e8f4dc', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 7, mapSize: 3072, centre: '0.4 0 -2.6', contact: 0.3, contactLift: 0.012, _comment: 'The ribbon of grass and all that stands on it.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#5a7a4a', strength: 0 } },
  ],
};

/* ---------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'flyPlay', build: 'udaan', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' ') },
  position: at(0, 0, 0),
};
const objects = [play];

for (const s of STEPS) {
  const name = named(s.key, s.name);
  objects.push(...name);
  step(s.say, s.length, { show: [play.id, ...name.map((o) => o.id)] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Things that fly, as a little play in a plain light-blue sky (app/src/builders/udaan.js): three soft clouds, and close to the child a thin ribbon of grass with a sister, her little brother and three flowers on it. ' +
    'Each thing comes in big, in the middle of the sky, does what its line says as the line says it, and then stays small and high, so the sky fills up. ' +
    'BIRD: slow big wing-beats, side on in the middle of the sky, then it flies off to wait. BUTTERFLY: flower, flower, flower. KITE: white streaks of wind, the grass and her hair lean, and the kite climbs high on its string, which she holds from then on. ' +
    'AEROPLANE: a smiling face at every window; it flies slowly far, far away, in sight all the way. HELICOPTER: it hovers with its rotor tipped to the child, the blades going round, and the pilot waves. ' +
    'BALLOON: two children in the basket; the flame puffs three times and it goes up in three steps. ' +
    'ROCKET: a pad comes up out of the grass, a solid 3, 2, 1 in the middle of the sky as each is said, fire and smoke, and it is gone out of the top; the page turns to deep blue with stars and the rocket is seen far off, still climbing. ' +
    'NO: an elephant flaps its ears like wings, jumps a hand high, comes down in a puff of dust, shrugs, and walks away; the children laugh kindly. ' +
    'Last: the bird, the kite, the aeroplane and the balloon come down again one by one as they are named. ' +
    'What must fall on a word falls on it in each of the four recordings (CUES in udaan.js). One name a step in one place, low in the middle, in solid letters all the same height, with its Hindi big under it in the same colour. ' +
    'Words, layout and the place all come from tools/build/thingsthatfly.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); widest row ${r3(Math.max(...STEPS.flatMap((s) => s.name.rows.map(across))))} m of ${NAME.widest}`);
