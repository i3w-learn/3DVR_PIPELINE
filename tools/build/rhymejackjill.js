#!/usr/bin/env node
/**
 * Lay out the rhyme "Jack and Jill" on a dry rocky hill above a village, with
 * a well on top.
 *
 *   node tools/build/rhymejackjill.js     writes app/stages/pahadkuan.json
 *                                         and app/lessons/eng-nur-rhyme-jackjill.json
 *
 * The rhyme pattern is the one tools/build/rhymetwinkle.js began (rules in
 * tools/lib/rhyme.js): a greeting under the title; one line of the rhyme per
 * step, its key word in solid letters, the line on a caption card, the word in
 * Hindi on a small card, and the scene acting the line as it is said; then the
 * whole rhyme together.
 *
 * Here: the child stands on the beaten earth at the foot of a round hill of
 * dry red-brown earth and rocks, with a village of mud and thatch houses round
 * it and bare brown hills far off (app/stages/pahadkuan.json). Stone steps
 * climb the hill to a village well on its flat top. Jack and Jill
 * (jackjilllife, in app/src/builders/jackjill.js) wave from the foot of the
 * steps, climb them (HILL), let the pail down the well and pull it up full
 * (WATER); Jack trips at the edge and tumbles head over heels down the hill
 * (FELL DOWN), and Jill comes tumbling after (TUMBLING). They end up sitting
 * at the bottom, get up, laugh and wave (FINE): nobody is hurt.
 *
 * The words hang high over the front of the hill, above where the children
 * are, so they never hide them.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, so adding or moving a step
 * means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { HILL, STEPS, WELL, heightAt, onHill } from '../../app/src/builders/jackjill-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-rhyme-jackjill';
const STAGE = 'pahadkuan';

const LINE = {
  one: 'Jack and Jill went up the hill,',
  two: 'To fetch a pail of water.',
  three: 'Jack fell down and broke his crown,',
  four: 'And Jill came tumbling after.',
};

/** Where the words hang: in the open sky left of the hilltop, so the well, the tree and the children up there are never behind a word. */
const ROW = { x: HILL.x - 3.0, word: { y: 3.45, z: -4.2 }, caption: { y: 2.97, z: -4.15 }, hindi: { y: 2.52, z: -4.1 } }; // hindi a little lower: at 2.6 its card touched the line above it

const STEPS_OF_LESSON = [
  {
    key: 'Hello', title: true,
    say: {
      en: 'Hello kids! Let\'s say a rhyme: Jack and Jill.',
      hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Jack and Jill.',
    },
  },
  {
    // They climb the steps to the well: about eight seconds of climbing.
    key: 'Hill', word: 'HILL', hindi: 'पहाड़ी', ink: '#c0532d', side: '#5e2412', line: LINE.one, extra: 2700,
    say: rhymeSay(LINE.one, 'जैक और जिल पहाड़ी पर चढ़े,'),
  },
  {
    key: 'Water', word: 'WATER', hindi: 'पानी', ink: '#2e7dd1', side: '#123f75', line: LINE.two, extra: 2100,
    say: rhymeSay(LINE.two, 'एक बाल्टी पानी लाने।'),
  },
  {
    key: 'Fell', word: 'FELL DOWN', hindi: 'गिर गया', ink: '#7b4fc4', side: '#3c2370', line: LINE.three, extra: 1500,
    say: rhymeSay(LINE.three, 'जैक फिसलकर नीचे गिर गया,'),
  },
  {
    key: 'Tumbling', word: 'TUMBLING', hindi: 'लुढ़कती', ink: '#1f9a8a', side: '#0d4f46', line: LINE.four, extra: 1400,
    say: rhymeSay(LINE.four, 'और जिल भी पीछे-पीछे लुढ़कती आई।'),
  },
  {
    // Not a line of the rhyme: they get up and laugh, so no child is left worried.
    key: 'Fine', word: 'FINE', hindi: 'ठीक हैं', ink: '#e0602a', side: '#7a2e0c', caption: 'Jack and Jill are fine!', extra: 1200,
    say: {
      en: 'Up they get! Jack and Jill are fine, and they laugh.',
      hi: 'दोनों उठ खड़े हुए! जैक और जिल ठीक हैं, और वे हँसते हैं।',
    },
  },
  {
    key: 'Together', together: true, extra: 2500,
    say: {
      en: `Now let's say it all together! ${LINE.one} ${LINE.two.replace(/^To/, 'to')} ${LINE.three} ${LINE.four.replace(/^And/, 'and')}`,
      hi: `अब सब मिलकर बोलो! ${LINE.one} ${LINE.two.replace(/^To/, 'to')} ${LINE.three} ${LINE.four.replace(/^And/, 'and')}`,
    },
  },
  {
    key: 'Bye', bye: true,
    say: { en: 'Well done, kids! Bye-bye, Jack and Jill!', hi: 'शाबाश बच्चो! टाटा, जैक और जिल!' },
  },
];

/* ------------------------------------------------------------------ place */

const r2 = (n) => Math.round(n * 100) / 100;
/** A thing standing on the land (on the hill where the hill is), sunk a little. */
const onLand = (model, x, z, turn, scale = 1, sink = 0) => ({
  model, position: at(r2(x), r2(heightAt(x, z) - sink), r2(z)), rotation: `0 ${turn} 0`, scale: `${scale} ${scale} ${scale}`,
});
/** A rock on the hill, `r` metres from its middle, `deg` round from the front. */
const rock = (r, deg, turn, scale) => {
  const p = onHill(r, deg);
  return { ...onLand('realboulder', p.x, p.z, turn, scale, 0.12 * scale), contact: false };
};

const stage = {
  id: STAGE,
  _comment:
    'A dry rocky hill above a village, for the rhyme "Jack and Jill": the child stands on cracked dry mud at the foot of a round hill of the same earth, with rocks on its slopes, ' +
    'stone steps up its front-right face and a village well on its flat top (posts, beam, pulley, rope: jackjill.js), an acacia beside the well, mud and thatch houses round the foot, a goat, and bare brown hills far off. ' +
    'No grass and no green lawn (Manas, 16 December 2026). The hill is drawn from the same ground pictures as the flat land, laid out the same way, so the two are one ground. ' +
    'WRITTEN BY tools/build/rhymejackjill.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.5, turn: 0, _comment: 'A clear bright sky, dimmed: the sun, not the sky, lights the hill, so the shadows are dark.' },
  ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 34 },
  sun: { position: '-9 13 7', color: '#fff0d4', intensity: 2.6, _comment: 'High, from the child\'s left and a little behind: the children, the rocks and the well throw dark shadows to the right and away, down the hill\'s far side.' },
  light: { sky: '#e4ecf2', ground: '#b98d68', intensity: 0.28 },
  fog: { color: '#e6dac6', near: 45, far: 170 },
  shadows: true,
  shadow: { extent: 11, mapSize: 3072, centre: `${HILL.x} 0 -4`, contactLift: 0.02, _comment: 'Round the hill from its foot to the well, so every shadow on it is sharp.' },
  start: { position: '0 1.25 1.4', facing: 0, _comment: 'Where the teacher\'s laptop looks from: a step and a half back, so the children at the foot of the hill, who are close now, are seen down to their feet. The child in the headset stands where they always do.' },
  props: [
    // The hill, its steps and its well (one ground with the flat land).
    { build: 'jackhill', contact: false, castShadow: false, position: '0 0 0', params: { texture: 'drymud', repeat: 34 } },

    // An acacia on the hilltop behind the well, for shade.
    onLand('realneem', WELL.x + 1.35, WELL.z - 1.0, 40, 0.62, 0.05),

    // Rocks on the slopes, kept off the steps and the ways the children tumble.
    rock(2.1, 62, 20, 1.1), rock(2.9, 82, 140, 1.4), rock(3.2, -84, 200, 1.3), rock(2.2, -108, 300, 1.1), rock(3.4, 44, 90, 1.0),
    rock(1.7, 135, 60, 1.2), rock(2.6, -140, 110, 1.5),

    // Dry shrubs on the hill's sides.
    { ...onLand('shrub', onHill(2.8, 120).x, onHill(2.8, 120).z, 160, 0.7, 0.05), contact: false },

    // A goat grazing at the foot of the hill, right of the steps. (Nearer the child and further right, only its head showed, cut off by the edge of the teacher's screen.)
    { model: 'realgoat', position: `${r2(STEPS.from.x + 2.6)} 0 ${r2(STEPS.from.z - 0.95)}`, rotation: '0 -75 0', contact: false },

    // The village round the foot of the hill.
    { model: 'realmudhouse', position: '-12.5 0 -7', rotation: '0 70 0', scale: '1 1 1' },
    { model: 'realthatchhouse', position: '-11 0 3.5', rotation: '0 100 0', scale: '1 1 1' },
    { model: 'realoldhouse', position: '15 0 -9', rotation: '0 -60 0', scale: '1 1 1' },
    { model: 'realmudhouse', position: '11 0 -13', rotation: '0 -40 0', scale: '1 1 1' },
    { model: 'realthatchhouse', position: '-7.5 0 -17', rotation: '0 20 0', scale: '1 1 1' },
    { model: 'realmudhouse', position: '4 0 9.5', rotation: '0 190 0', scale: '1 1 1' },
    { model: 'realthatchhouse', position: '-5.5 0 10', rotation: '0 160 0', scale: '1 1 1' },
    { model: 'realmudwall', position: '9.5 0 1.5', rotation: '0 -70 0', scale: '1 1 1' },

    // Bare brown hills far off.
    { build: 'hills', contact: false, castShadow: false, position: '0 0 0', params: { radius: 115, count: 18, height: 20, width: 40, color: '#a07c58', haze: '#e6d9c4', seed: 12 } },

    // Jack and Jill.
    { build: 'jackjilllife', contact: false, position: '0 0 0', params: { acts: 'hello up fetch fell tumble fine together bye' } },
  ],
};

/* ----------------------------------------------------------------- lesson */

const BUDGET = {
  distinctProps: 9,
  triangles: 150000,
  why:
    'The checker counts every step\'s things at once and every caster twice. A village hill is made of many things: the hill drawn in code (about 10,000 triangles), seven rocks, a shrub, an acacia, seven village houses, a wall and a goat. ' +
    'Jack and Jill are two children of about 6,000 triangles each; the well, the steps, the pail and the rope are drawn in code.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);
const row = (id, text, ink, side) => keyWord(font, id, text, ink, { x: ROW.x, y: ROW.word.y, z: ROW.word.z, most: 0.55, widest: 3.3, side });

const title = [
  ...row('wordTitle', 'JACK AND JILL', '#c0532d', '#5e2412'),
  caption('captionTitle', 'Jack and Jill', ROW.x, ROW.caption.y, ROW.caption.z, 0.28),
  hindiCard('hindiTitle', 'जैक और जिल', ROW.x, ROW.hindi.y, ROW.hindi.z),
];
objects.push(...title);

const verse = [LINE.one, LINE.two, LINE.three, LINE.four].map((text, i) =>
  caption(`captionVerse${i + 1}`, text, ROW.x, 3.62 - i * 0.34, -4.15, 0.22));
objects.push(...verse);

const bye = [
  ...row('wordBye', 'BYE BYE', '#c0532d', '#5e2412'),
  hindiCard('hindiBye', 'टाटा', ROW.x, ROW.caption.y, ROW.caption.z),
];
objects.push(...bye);

for (const s of STEPS_OF_LESSON) {
  const shown = [];
  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.bye) shown.push(...bye);

  if (s.word) {
    const named = [
      ...row(`word${s.key}`, s.word, s.ink, s.side),
      caption(`caption${s.key}`, s.caption ?? s.line, ROW.x, ROW.caption.y, ROW.caption.z, 0.26),
      hindiCard(`hindi${s.key}`, s.hindi, ROW.x, ROW.hindi.y, ROW.hindi.z),
    ];
    objects.push(...named);
    shown.push(...named);
  }

  step(s.say, rhymeLength(s.say.en, s.extra ?? 1200), { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Jack and Jill", a line a step, on a dry rocky hill above a village with a well on top. Jack and Jill wave from the foot of the stone steps, climb them to the well (HILL), ' +
    'let the pail down the well on the rope and pull it up full (WATER); Jack trips at the edge and tumbles head over heels down the hill, and sits up at the bottom rubbing his head (FELL DOWN); ' +
    'Jill comes tumbling after (TUMBLING); then they get up, laugh and wave: nobody is hurt (FINE); then the whole rhyme together, and bye-bye. Each line: key word in solid letters, the line on a caption card, the word in Hindi. ' +
    'The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia. "Broke his crown" is given as "slipped and fell" in the meanings, and no hurt is shown. ' +
    'Words and layout come from tools/build/rhymejackjill.js (the rhyme pattern is described there and in tools/lib/rhyme.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};

const stageFile = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);
await fs.writeFile(stageFile, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile)}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
