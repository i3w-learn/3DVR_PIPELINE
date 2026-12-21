#!/usr/bin/env node
/**
 * Lay out the rhyme "Jack and Jill" on a round green hill with a well on top.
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
 * THE PLACE (Manas sent a cartoon of the rhyme to go by, 22 December 2026: a
 * bright clean picture-book world, the two children big in the picture). One
 * round green hill against a blue sky with fat white clouds; a brown earth
 * path winding up its front; a stone well with a wooden frame, a rope and a
 * red pail on its very top; big round trees, bushes, flowers, a fence and a
 * far cottage at its foot. The land is drawn in plain bright colours
 * (`jackhill` in app/src/builders/jackjill.js; the sky is `cosysky`), as the
 * cosy farm is, so it is one world with the trees and flowers that stand on
 * it. Where everything is, is in app/src/builders/jackjill-plan.js.
 *
 * THE CHILD GOES UP THE HILL TOO. The hello is at the foot of the path, Jack
 * and Jill a step and a half away, the whole hill behind them. For "went up
 * the hill" the child walks up the path behind them (`stand`, see
 * app/src/behaviours/travel.js) to a place part of the way up, and stays
 * there: the well is then under four metres off, a little above the child's
 * eyes, and the tumbles come down the last steep piece of the path to the
 * child's feet. Seen from the foot, two children at a well on top of a real
 * hill are a tenth of the view high: that was the fault of the versions
 * before this one. The step with the walk in it lasts the walk and its voice.
 *
 * WHAT JACK AND JILL DO, and when, is `jackjilllife` (jackjill.js) and the
 * `BEATS` of jackjill-plan.js: every moment is a part of its step's spoken
 * time, and this tool hands over how long each step lasts (`times`) and how
 * long the child walks before the voice (`walks`). So after the steps are
 * given new lengths (a sung voice, `npm run content:timing`), run this tool
 * again and the acting stretches to fit; to move one moment, change its
 * number in `BEATS`.
 *
 * The words hang in the open sky to the left of the well, clear of the two
 * children and of the well wherever they are in that step.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, so adding or moving a step
 * means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { walkMs } from '../../app/src/behaviours/walk-time.js';
import { HILL, PATH, PATH_WIDE, PAIL_BOUNCES, PAIL_REST, SPOTS, STANDS, TOP, TUMBLE, WELL, along, heightAt } from '../../app/src/builders/jackjill-plan.js';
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

/** Where the child stands: at the foot for the hello, and part of the way up the hill from "went up the hill" on. */
const STAND = { foot: at(...STANDS.foot), up: at(...STANDS.up) };
/** How long the child walks up, in ms: the voice of that step waits for it (lesson-sync.js), so the step lasts that much longer. */
const WALK_UP = Math.round(walkMs(STAND.foot, STAND.up));
/** What "went up the hill" lasted before the walk was put in front of it: its voice in the longest language, and a breath (`npm run content:timing`, December 2026). */
const SPOKEN_UP = 9640;

/**
 * Where the words hang: in the open sky to the left of the well. `foot` is
 * for the hello, seen from the foot of the hill; `up` is for every step after
 * it, seen from the place up the hill, where the well is near and high: left
 * of Jill at the well, above the hill's shoulder.
 */
const ROWS = {
  foot: { x: -3.5, z: -8.4, word: 4.95, caption: 4.38, hindi: 3.88, most: 0.6, widest: 3.6 },
  up: { x: -2.75, z: -10.3, word: TOP + 2.3, caption: TOP + 1.78, hindi: TOP + 1.32, most: 0.5, widest: 2.7 },
};

const STEPS_OF_LESSON = [
  {
    key: 'Hello', title: true,
    say: {
      en: 'Hello kids! Let\'s say a rhyme: Jack and Jill.',
      hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Jack and Jill.',
    },
  },
  {
    // The child walks up behind them first: the step lasts the walk and the voice.
    key: 'Hill', word: 'HILL', hindi: 'पहाड़ी', ink: '#e2531f', side: '#7a2608', line: LINE.one, extra: 2700, least: SPOKEN_UP + WALK_UP,
    say: rhymeSay(LINE.one, 'जैक और जिल पहाड़ी पर चढ़े,'),
  },
  {
    key: 'Water', word: 'WATER', hindi: 'पानी', ink: '#1f6fe0', side: '#0d3a80', line: LINE.two, extra: 2100,
    say: rhymeSay(LINE.two, 'एक बाल्टी पानी लाने।'),
  },
  {
    key: 'Fell', word: 'FELL DOWN', hindi: 'गिर गया', ink: '#8a3fd1', side: '#431a78', line: LINE.three, extra: 1500,
    say: rhymeSay(LINE.three, 'जैक फिसलकर नीचे गिर गया,'),
  },
  {
    key: 'Tumbling', word: 'TUMBLING', hindi: 'लुढ़कती', ink: '#e0348a', side: '#7a1147', line: LINE.four, extra: 1400,
    say: rhymeSay(LINE.four, 'और जिल भी पीछे-पीछे लुढ़कती आई।'),
  },
  {
    // Not a line of the rhyme: they get up and laugh, so no child is left worried.
    key: 'Fine', word: 'FINE', hindi: 'ठीक हैं', ink: '#f08a00', side: '#8a4a00', caption: 'Jack and Jill are fine!', extra: 1200,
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
/** The same land every time: a stand-in for chance that always gives the same numbers. */
function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
const random = seeded(19);

/** Where the children walk, tumble, sit and stand, and where the pail bounces: nothing is planted on these. */
const KEEP_CLEAR = [
  ...Object.values(SPOTS), ...TUMBLE.jack.pts, ...TUMBLE.jill.pts, PAIL_REST,
  ...PAIL_BOUNCES.map(([x, z]) => ({ x, z })), { x: STANDS.up[0], z: STANDS.up[2] }, { x: 0, z: 0 },
];
const clearOf = (x, z, room) => KEEP_CLEAR.every((p) => Math.hypot(p.x - x, p.z - z) > room);
/** How far a place is from the middle of the path. */
const offPath = (x, z) => PATH.pts.reduce((least, p) => Math.min(least, Math.hypot(p.x - x, p.z - z)), Infinity);
const offWell = (x, z) => Math.hypot(x - WELL.x, z - WELL.z);

/** One model stood in many places on the land (`planted`, cosyfarm.js): each "x z size turn" and how high the land is there. */
const spot = (x, z, size, turn, sink = 0) => `${r2(x)} ${r2(z)} ${r2(size)} ${Math.round(turn)} ${r2(heightAt(x, z) - sink)}`;
const planted = (model, spots, castShadow = true) => ({ build: 'planted', position: '0 0 0', contact: false, castShadow, params: { model, spots: spots.join(', ') } });

/** How far a place is from where the child stands, at the foot or up the hill: the nearer of the two. */
const offChild = (x, z) => Math.min(Math.hypot(x, z), Math.hypot(x - STANDS.up[0], z - STANDS.up[2]));

/*
 * Big round trees: at the foot of the hill well off to the left and the right, so the hill itself stands clear
 * against the sky; one behind the hill to the right of the well; and far off all round, and behind the child. None
 * in the sky to the left of the well, where the words hang.
 */
const oaks = [
  [-12.5, -9, 1.15, 40], [11.5, -8, 1.2, 200], [9.8, -16.4, 1.05, 300], [-14, -3, 1.1, 80],
  [-20, -13, 1.3, 120], [19, -9, 1.2, 250], [-15, 4, 1.15, 60], [14, 5.5, 1.25, 170], [-5, 9, 1.2, 20], [6.5, 10, 1.1, 280],
  [26, -24, 1.4, 90], [-28, -26, 1.4, 200],
].map(([x, z, size, turn]) => spot(x, z, size, turn, 0.05));
const trees = [
  [14, -13.2, 1.15, 100], [-9.5, -1.4, 0.95, 220], [10, 0.2, 1.0, 300], [-17.5, -18, 1.25, 160],
  [-22, 0, 1.2, 10], [22, 1, 1.15, 240], [0.5, 14, 1.2, 70], [-11, 11, 1.1, 130], [12, 12, 1.15, 330], [20, -20, 1.3, 30],
].map(([x, z, size, turn]) => spot(x, z, size, turn, 0.05));

/* Bushes: at the foot of the hill either side of the path, on its shoulders, and by the well. */
const bushes = [
  [-3, -3.1, 1.1, 30], [3.1, -2.9, 1.0, 200], [-5.6, -1.6, 1.3, 120], [-3.6, -8.6, 0.95, 60], [3.4, -8.2, 1.0, 300],
  [3.3, -10.2, 1.0, 20], [-4.8, -5.6, 1.1, 250], [5, -5.2, 1.2, 90], [-7.5, -11.5, 1.2, 10], [6, -1.4, 1.2, 160],
].map(([x, z, size, turn]) => spot(x, z, size, turn, 0.04));
const bigBushes = [
  [-8.4, -4.8, 1.0, 150], [8.6, -9.6, 1.0, 260], [8.2, -3.4, 0.95, 70], [-4.4, 5.2, 1.0, 310], [5, 6, 1.1, 200],
].map(([x, z, size, turn]) => spot(x, z, size, turn, 0.05));

/*
 * Flowers, bright ones, in threes: along both sides of the path from the foot to the well, and scattered over the
 * front of the hill and the grass at its foot. Small, and none within two steps of the child: at arm's length a
 * flower drawn this plainly is a coloured block.
 */
const flowers = { kitflowerred: [], kitfloweryellow: [], kitflowerpurple: [] };
const kinds = Object.keys(flowers);
const bunch = (x, z, kind, many) => {
  for (let i = 0; i < many; i += 1) {
    const fx = x + (random() - 0.5) * 0.45, fz = z + (random() - 0.5) * 0.45;
    if (!clearOf(fx, fz, 0.55) || offChild(fx, fz) < 1.9 || offPath(fx, fz) < PATH_WIDE / 2 + 0.25 || offWell(fx, fz) < 1.35) continue;
    flowers[kind].push(spot(fx, fz, 0.62 + random() * 0.3, random() * 360));
  }
};
let nth = 0;
for (let g = 2.2; g < PATH.length - 0.6; g += 0.7 + random() * 0.35) {
  const w = along(PATH, g);
  for (const side of [-1, 1]) {
    if (random() < 0.2) continue;
    const off = side * (PATH_WIDE / 2 + 0.42 + random() * 0.5);
    bunch(w.x - Math.cos(w.facing) * off, w.z + Math.sin(w.facing) * off, kinds[nth % 3], 3);
    nth += 1;
  }
}
for (let i = 0; i < 60; i += 1) {
  const x = -8 + random() * 17.5, z = 2 - random() * 13.5;
  if (offPath(x, z) < 1.7) continue;
  bunch(x, z, kinds[i % 3], 3);
}

/* Tufts of longer grass, so the green is never bare: over the hill and the grass round it, off the path. */
const tufts = [];
for (let i = 0; i < 110; i += 1) {
  const x = -9.5 + random() * 20.5, z = 4 - random() * 19;
  if (offPath(x, z) < PATH_WIDE / 2 + 0.3 || !clearOf(x, z, 0.6) || offChild(x, z) < 1.1 || offWell(x, z) < 1.4) continue;
  tufts.push(spot(x, z, 0.7 + random() * 0.6, random() * 360));
}

/* A wooden fence along the foot of the hill, off to the left and to the right of the path. */
const fence = [];
for (const side of [-1, 1]) {
  for (let i = 0; i < 5; i += 1) fence.push(spot(side * (3.6 + i * 1.9), -1.3 - i * 0.62, 1, side * 18));
}
const rocks = [[-2.1, -1.5, 0.5, 30], [1.9, -3.3, 0.42, 200], [3.9, -0.6, 0.55, 120], [-6.2, -6.4, 0.65, 60], [2.5, -6.6, 0.4, 280]].map(([x, z, size, turn]) => spot(x, z, size, turn, 0.05));

const SUN = '-9 12 6';

const stage = {
  id: STAGE,
  _comment:
    'A round green hill with a well on top, for the rhyme "Jack and Jill", in the bright plain colours of a picture book (Manas sent a cartoon of the rhyme to go by, 22 December 2026). ' +
    'A wide green field, one round hill with a brown earth path winding up its front and a stone well with a wooden frame, a rope and a red pail on its top, a cottage far off and soft low hills on the horizon (`jackhill`, app/src/builders/jackjill.js); ' +
    'a blue sky with fat white clouds (`cosysky`); big round trees, bushes, flowers, grass and a fence (models stood by `planted`). The photographed sky is kept only for its light. ' +
    'The child walks up the hill behind Jack and Jill (the lesson\'s `stand`), so the land is dressed to be looked at from the foot and from part of the way up. ' +
    'WRITTEN BY tools/build/rhymejackjill.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.55, turn: -116 },
  sun: { position: SUN, color: '#fff3dc', intensity: 2.3, _comment: 'High, from the child\'s left and a little behind them: the two children\'s faces are in the light, and everything throws a clear dark shadow to the right and away, up the hill.' },
  light: { sky: '#e6f1ff', ground: '#a9dc86', intensity: 0.4 },
  fog: { color: '#d9efff', near: 70, far: 240 },
  shadows: true,
  shadow: { extent: 13, mapSize: 3072, centre: '0 1 -4', contactLift: 0.02, _comment: 'The shadow picture lies over the thirteen metres round the child, wherever on the hill they stand (the land slides, the light does not): from behind them to beyond the well, so every shadow near them is sharp.' },
  start: { position: '0 1.25 0', facing: 0, _comment: 'The teacher\'s laptop looks from where the child stands.' },
  props: [
    { build: 'cosysky', position: '0 0 0', contact: false, castShadow: false, params: { top: '#2f86ea', low: '#cfeaff', clouds: 15, seed: 4 } },
    { build: 'jackhill', position: '0 0 0', contact: false, params: { sun: SUN } },

    planted('kitoak', oaks),
    planted('kittree', trees),
    planted('kitbush', bushes),
    planted('kitbushlarge', bigBushes),
    ...kinds.map((kind) => planted(kind, flowers[kind])),
    planted('kitgrass', tufts, false),
    planted('cosyfence', fence),
    planted('kitrock', rocks),
  ],
};

/* ----------------------------------------------------------------- lesson */

const BUDGET = {
  distinctProps: 4,
  triangles: 150000,
  why:
    'Nothing is raised. Counted in the browser: the drawn land (field, hill, path, well, cottage, far hills) is about 32,000 triangles, the clouds 8,600, ' +
    'the tufts of grass 23,700, the flowers 13,600, the fence 6,100, the trees, bushes and rocks 4,500, and Jack, Jill and the pail 12,600: ' +
    'about 100,000 to 120,000 drawn in a picture with the shadows, in 45 to 65 draw calls.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);
const row = (R, id, text, ink, side) => keyWord(font, id, text, ink, { x: R.x, y: R.word, z: R.z, most: R.most, widest: R.widest, side });

const title = [
  ...row(ROWS.foot, 'wordTitle', 'JACK AND JILL', '#e2531f', '#7a2608'),
  caption('captionTitle', 'Jack and Jill', ROWS.foot.x, ROWS.foot.caption, ROWS.foot.z + 0.05, 0.3),
  hindiCard('hindiTitle', 'जैक और जिल', ROWS.foot.x, ROWS.foot.hindi, ROWS.foot.z + 0.1, 0.4),
];
objects.push(...title);

const UP = ROWS.up;
const verse = [LINE.one, LINE.two, LINE.three, LINE.four].map((text, i) =>
  caption(`captionVerse${i + 1}`, text, UP.x - 0.2, UP.word + 0.5 - i * 0.44, UP.z + 0.05, 0.24));
objects.push(...verse);

const bye = [
  ...row(UP, 'wordBye', 'BYE BYE', '#e2531f', '#7a2608'),
  hindiCard('hindiBye', 'टाटा', UP.x, UP.caption - 0.08, UP.z + 0.05),
];
objects.push(...bye);

STEPS_OF_LESSON.forEach((s, i) => {
  const shown = [];
  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.bye) shown.push(...bye);

  if (s.word) {
    const named = [
      ...row(UP, `word${s.key}`, s.word, s.ink, s.side),
      caption(`caption${s.key}`, s.caption ?? s.line, UP.x, UP.caption, UP.z + 0.05, 0.2),
      hindiCard(`hindi${s.key}`, s.hindi, UP.x, UP.hindi, UP.z + 0.1, 0.34),
    ];
    objects.push(...named);
    shown.push(...named);
  }

  step(s.say, Math.max(rhymeLength(s.say.en, s.extra ?? 1200), s.least ?? 0), { show: ids(shown), stand: i === 0 ? STAND.foot : STAND.up });
});

// What Jack and Jill do, step by step, and how long each step is: its acting is laid out over its spoken time.
const seconds = (ms) => Math.round(ms / 10) / 100;
stage.props.push({
  build: 'jackjilllife', contact: false, position: '0 0 0',
  params: {
    acts: 'hello up fetch fell tumble fine together bye',
    times: steps.map((s) => seconds(s.duration)).join(' '),
    walks: steps.map((s, i) => seconds(i === 1 ? WALK_UP : 0)).join(' '),
  },
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Jack and Jill", a line a step, on a round green hill with a well on top, in a bright picture-book look. Jack and Jill wave from the foot of the path, close (hello); they go up the path side by side with the pail, ' +
    'and the child walks up behind them (`stand`) to a place part of the way up, where the well is near (HILL); Jack hooks the pail on, lets it down the well and pulls it up brimming (WATER); ' +
    'he sets off down with it, trips, and tumbles head over heels down the path to the child\'s feet, the pail bouncing beside him and the water flying out, and sits up holding his head with stars going round it (FELL DOWN); ' +
    'Jill comes tumbling after and sits beside him (TUMBLING); then they get up, dust themselves off, jump and laugh: nobody is hurt (FINE); then the whole rhyme together, and bye-bye. Each line: key word in solid letters, the line on a caption card, the word in Hindi. ' +
    'The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia. "Broke his crown" is given as "slipped and fell" in the meanings, and no hurt is shown. ' +
    'Words and layout come from tools/build/rhymejackjill.js (the rhyme pattern is described there and in tools/lib/rhyme.js); what happens when is `BEATS` in app/src/builders/jackjill-plan.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

const stageFile = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);
await fs.writeFile(stageFile, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile)}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; the walk up takes ${seconds(WALK_UP)} s`);
