#!/usr/bin/env node
/**
 * Lay out the rhyme "Baa Baa Black Sheep" at a sheep pen in a hill village.
 *
 *   node tools/build/rhymebaabaa.js     writes app/stages/bhedbada.json
 *                                       and app/lessons/eng-nur-rhyme-baabaa.json
 *
 * The rhyme pattern is the one tools/build/rhymetwinkle.js began (rules in
 * tools/lib/rhyme.js): a greeting under the title; one line of the rhyme per
 * step, its key word in solid letters, the line on a caption card, the word in
 * Hindi on a small card, and the scene acting the line as it is said; then the
 * whole rhyme together.
 *
 * Here: the child stands at the dry-stone wall of a sheep pen in a hill
 * village (app/stages/bhedbada.json), white sheep grazing inside, stone
 * houses with slate roofs behind it and the mountains beyond. A village man
 * in a turban (the master) stands on the left of the wall and a woman in a
 * saree (the dame) on the right; a lane runs down the right side of the pen
 * to the little boy's house; the boy stands at the near end of the lane, where
 * he is seen whole. The black sheep walks out through the gateway in the wall,
 * turns its face to the child and baas ("have you any wool?"); three bags of
 * wool pop up beside it ("three bags full!"); and one by one they are lifted
 * to the master, to the dame, and across to the little boy, who holds out
 * his hands for it (baabaalife, app/src/builders/baabaa.js).
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, so adding or moving a step
 * means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-rhyme-baabaa';
const STAGE = 'bhedbada';

const LINE = {
  one: 'Baa, baa, black sheep, have you any wool?',
  two: 'Yes sir, yes sir, three bags full!',
  three: 'One for the master,',
  four: 'One for the dame,',
  five: 'And one for the little boy who lives down the lane.',
};

/**
 * Where the words hang: over the black sheep's head, near enough to read, against the open sky
 * (the big peak stands off to the right, not behind them).
 */
const ROW = { word: { y: 2.72, z: -4.7 }, caption: { y: 2.2, z: -4.65 }, hindi: { y: 1.8, z: -4.6 } };

/** The pen: its dry-stone walls, from x −3.8 to 3, z −3.6 to −10. */
const PEN = { left: -3.8, right: 3, front: -3.6, back: -10 };
/** The gateway in the front wall, in front of the child: the black sheep walks out through it, so all of it is seen. */
const GAP = { left: -1.0, right: 1.0 };

/** Where the black sheep stands at the start (grazing in the pen), and where it stops (out through the gateway, between the master and the dame). */
const SHEEP_BACK = [-0.4, 0, -7.2];
const SHEEP_FRONT = [0, 0, -3.3];
/** Which way it stands there: its face to the child, turned a little so its side is seen too (0 is nose to the child for this model). */
const FACING = 28;

/** The master and the dame, just this side of the wall; the little boy's door down the lane. */
const MASTER = { x: -2.05, z: -2.5, turn: 35 };
const DAME = { x: 1.9, z: -2.6, turn: -32 };
/** The little boy has come up the lane to its near end, where he is seen whole, clear of the pen's walls and of the dame. */
const BOY = { x: 4.9, z: -4.9, turn: -40 };

const blackSheep = (id, path, calls) => ({
  id, model: 'realblacksheep', contact: false, castShadow: true,
  position: at(...path[0].at), scale: '1.4 1.4 1.4',
  sound: 'sheep.mp3',
  perform: {
    ...(calls ? { calls } : {}),
    moves: { amble: { clip: 'Animation', speed: 1 } },
    play: [{ t: 0, move: 'amble' }],
    path,
  },
});

const STEPS = [
  {
    key: 'Hello', title: true,
    say: {
      en: 'Hello kids! Let\'s say a rhyme: Baa Baa Black Sheep.',
      hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Baa Baa Black Sheep.',
    },
    sheep: [{ t: 0, at: SHEEP_BACK, yaw: 50, stop: true }],
  },
  {
    key: 'Sheep', word: 'SHEEP', hindi: 'भेड़', ink: '#3b3b46', side: '#15151c', line: LINE.one,
    say: rhymeSay(LINE.one, 'बा बा काली भेड़, क्या तुम्हारे पास ऊन है?'),
    // It walks up from the back of the pen to the wall, and baas when the line is said.
    sheep: [{ t: 0, at: SHEEP_BACK, yaw: 50 }, { t: 0.5, at: SHEEP_BACK, yaw: 5 }, { t: 3.2, at: [0, 0, -3.7], yaw: 0 }, { t: 3.7, at: SHEEP_FRONT, yaw: FACING, stop: true }],
    calls: 4.2,
  },
  {
    key: 'Bags', word: 'THREE BAGS', hindi: 'तीन थैले', ink: '#b5752a', side: '#6b4214', line: LINE.two,
    say: rhymeSay(LINE.two, 'हाँ जी, हाँ जी, तीन थैले भरे!'),
    sheep: [{ t: 0, at: SHEEP_FRONT, yaw: FACING, stop: true }],
  },
  {
    key: 'Master', word: 'MASTER', hindi: 'मालिक', ink: '#c0392b', side: '#6e1a12', line: LINE.three,
    say: rhymeSay(LINE.three, 'एक मालिक के लिए,'),
    sheep: [{ t: 0, at: SHEEP_FRONT, yaw: FACING, stop: true }],
  },
  {
    key: 'Dame', word: 'DAME', hindi: 'मालकिन', ink: '#d6457c', side: '#7a1d44', line: LINE.four,
    say: rhymeSay(LINE.four, 'एक मालकिन के लिए,'),
    sheep: [{ t: 0, at: SHEEP_FRONT, yaw: FACING, stop: true }],
  },
  {
    key: 'Boy', word: 'LITTLE BOY', hindi: 'छोटा लड़का', ink: '#2b6cc4', side: '#12366e', line: LINE.five,
    say: rhymeSay(LINE.five, 'और एक उस छोटे लड़के के लिए, जो गली में रहता है।'),
    sheep: [{ t: 0, at: SHEEP_FRONT, yaw: FACING, stop: true }],
  },
  {
    key: 'Together', together: true,
    say: {
      en: `Now let's say it all together! ${LINE.one} ${LINE.two} ${LINE.three} ${LINE.four.replace(/^One/, 'one')} ${LINE.five.replace(/^And/, 'and')}`,
      hi: `अब सब मिलकर बोलो! ${LINE.one} ${LINE.two} ${LINE.three} ${LINE.four.replace(/^One/, 'one')} ${LINE.five.replace(/^And/, 'and')}`,
    },
    sheep: [{ t: 0, at: SHEEP_FRONT, yaw: FACING, stop: true }],
  },
  {
    key: 'Bye', bye: true,
    say: { en: 'Well done, kids! Bye-bye, black sheep!', hi: 'शाबाश बच्चो! टाटा, काली भेड़!' },
    sheep: [{ t: 0, at: SHEEP_FRONT, yaw: FACING, stop: true }],
    calls: 3.2,
  },
];

/* ------------------------------------------------------------------ place */

const wall = (x, z, length, turn, height = 0.95, seed = 1, color = '#8d8576') => ({
  build: 'drystone', contact: false, castShadow: true,
  position: at(x, 0, z), rotation: `0 ${turn} 0`,
  params: { length, height, thick: 0.6, color, seed },
});

const stage = {
  id: STAGE,
  _comment:
    'A sheep pen in a hill village, for the rhyme "Baa Baa Black Sheep": the child stands at its dry-stone wall (flat field stones stacked without mortar, as hill villages pen their sheep), ' +
    'white sheep grazing on the trodden earth inside, stone houses behind it and beyond them brown hills and the mountains. A lane of packed earth runs down the right side of the pen to the little boy\'s house. ' +
    'No grass and no green lawn (Manas, 16 December 2026): trodden earth, stone and slate, the hills dry and brown. The master, the dame, the black sheep, the bags and the little boy are the lesson\'s. ' +
    'WRITTEN BY tools/build/rhymebaabaa.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, turn: 20, _comment: 'Dimmed so the sun, not the sky, lights the pen: that is what makes a shadow dark.' },
  ground: { color: 'earth_color.jpg', normal: 'earth_normal.jpg', rough: 'earth_rough.jpg', ao: 'earth_ao.jpg', repeat: 40 },
  sun: { position: '-11 12 7', color: '#fff1dc', intensity: 2.35, _comment: 'Low and to the child\'s left, a little behind: the stones and the sheep throw their shadows to the right and away.' },
  light: { sky: '#e3ebf2', ground: '#a8926e', intensity: 0.27 },
  fog: { color: '#d9e1e8', near: 60, far: 240 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0 0 -5', contactLift: 0.02 },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    { build: 'path', contact: false, castShadow: false, position: '0 0 -6', _comment: 'The village ground: dry packed earth.', params: { length: 60, width: 44, kerb: 0, surface: 'earth', tint: '#c2a27c', repeat: 26 } },
    { build: 'path', contact: false, castShadow: false, position: at((PEN.left + PEN.right) / 2, 0.004, (PEN.front + PEN.back) / 2), _comment: 'The floor of the pen, trodden darker by the sheep.', params: { length: PEN.front - PEN.back - 0.4, width: PEN.right - PEN.left - 0.4, kerb: 0, surface: 'earth', tint: '#9c8264', repeat: 6 } },
    { build: 'path', contact: false, castShadow: false, position: '4.25 0.006 -7.4', _comment: 'The lane down the right side of the pen, to the little boy\'s door.', params: { length: 12, width: 1.9, kerb: 0, surface: 'plaster', tint: '#b8996f', repeat: 8 } },

    // The pen's walls: lower at the front, where the child looks over.
    wall((PEN.left + GAP.left) / 2, PEN.front, GAP.left - PEN.left, 0, 0.6, 3),
    wall((GAP.right + PEN.right) / 2, PEN.front, PEN.right - GAP.right, 0, 0.6, 4),
    wall((PEN.left + PEN.right) / 2, PEN.back, PEN.right - PEN.left, 0, 0.95, 5),
    wall(PEN.left, (PEN.front + PEN.back) / 2, PEN.front - PEN.back, 90, 0.8, 7),
    wall(PEN.right, (PEN.front + PEN.back) / 2, PEN.front - PEN.back, 90, 0.8, 9),
    // The lane's far side, and the low walls that close the yard round the child.
    wall(5.5, -6.4, 10, 90, 0.9, 13, '#857c6c'),
    wall(-3.4, 3.2, 8.4, 0, 0.9, 15, '#857c6c'),
    wall(3.5, 3.2, 4, 0, 0.9, 17, '#857c6c'),

    // A wooden gate in the pen's left wall, and hay for the sheep.
    { model: 'realwoodgate', position: at(PEN.left, 0, -6.4), rotation: '0 90 0', scale: '0.8 0.8 0.8' },
    { model: 'realhaybale', position: '-3 0 -9.2', rotation: '0 25 0', scale: '0.8 0.8 0.8' },
    { model: 'realfodder', position: '2.2 0 -9.3', rotation: '0 -15 0', scale: '0.7 0.7 0.7' },

    // White sheep grazing at the back of the pen.
    { model: 'realsheep', position: '-2.6 0 -7.6', rotation: '0 70 0', scale: '1.15 1.15 1.15' },
    { model: 'realsheep', position: '1.7 0 -8.6', rotation: '0 -120 0', scale: '1.1 1.1 1.1' },
    { model: 'realsheep', position: '-1.6 0 -9.2', rotation: '0 200 0', scale: '1.05 1.05 1.05' },
    { model: 'realsheep', position: '2.1 0 -5.6', rotation: '0 -60 0', scale: '1.1 1.1 1.1' },

    // The village: mud-and-stone houses behind the pen and round about.
    { model: 'realmudhouse', position: '-5.5 0 -17', rotation: '0 8 0', scale: '0.9 0.9 0.9' },
    { model: 'realthatchhouse', position: '1 0 -18.5', rotation: '0 -6 0', scale: '1 1 1' },
    { model: 'realmudhouse', position: '6 0 -15.2', rotation: '0 -25 0', scale: '0.75 0.75 0.75', _comment: 'The little boy\'s house, at the end of the lane.' },
    { model: 'realthatchhouse', position: '-13 0 -8', rotation: '0 60 0', scale: '1 1 1' },
    { model: 'realmudhouse', position: '12 0 -5', rotation: '0 -80 0', scale: '0.9 0.9 0.9' },
    { model: 'realthatchhouse', position: '-10 0 9', rotation: '0 160 0', scale: '1 1 1' },
    { model: 'realmudhouse', position: '9 0 10', rotation: '0 200 0', scale: '0.9 0.9 0.9' },

    // A few hill firs between the houses.
    { model: 'realfir', position: '-9.5 0 -19', scale: '1 1 1' },
    { model: 'realfir', position: '10 0 -17', scale: '0.9 0.9 0.9' },
    { model: 'realfir', position: '-15 0 2', scale: '1.1 1.1 1.1' },

    // The mountains, far off all round (sized as in the hill bazaar).
    { model: 'realrange', position: '0 -0.5 -110', rotation: '0 90 0', scale: '0.32 0.9 0.32', contact: false, castShadow: false },
    { model: 'realpeak', position: '96 -0.5 -78', rotation: '0 138 0', scale: '0.4 1.25 0.4', contact: false, castShadow: false },
    { model: 'realrange', position: '112 -0.5 4', rotation: '0 182 0', scale: '0.32 0.85 0.32', contact: false, castShadow: false },
    { model: 'realrange', position: '-112 -0.5 4', rotation: '0 358 0', scale: '0.32 0.9 0.32', contact: false, castShadow: false },

    // The bags and the little boy down the lane.
    {
      build: 'baabaalife', contact: false, position: '0 0 0',
      params: {
        acts: 'hello sheep three master dame little together bye',
        bags: '-1.2 -3.05, 0.92 -2.85, -0.62 -2.4',
        master: `${MASTER.x + 0.45} ${MASTER.z - 0.2}`,
        dame: `${DAME.x - 0.45} ${DAME.z - 0.2}`,
        lad: `${BOY.x - 0.8} ${BOY.z + 0.3}`,
        boy: `${BOY.x} ${BOY.z} ${BOY.turn}`,
      },
    },
  ],
};

/* ----------------------------------------------------------------- lesson */

const BUDGET = {
  distinctProps: 12,
  triangles: 210000,
  why:
    'The checker counts every step\'s things at once and every caster twice: about 207,000. Measured in the browser (renderer.info, shadow pass included): 133,000 to 149,000 a step. A village pen is made of many small things: dry-stone walls drawn in code, five sheep, hay, a gate, seven village houses, firs and mountains. ' +
    'The master and the dame are two figures of about 12,000 and 15,000 triangles; the bags and the little boy are drawn in code.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

// The master and the dame, on every step.
const people = [
  { id: 'master', model: 'realturbanman', position: at(MASTER.x, 0, MASTER.z), rotation: `0 ${MASTER.turn} 0`, scale: '1 1 1' },
  { id: 'dame', model: 'realsareewoman', position: at(DAME.x, 0, DAME.z), rotation: `0 ${DAME.turn} 0`, scale: '1 1 1' },
];
objects.push(...people);

const title = [
  ...keyWord(font, 'wordTitle', 'BAA BAA', '#3b3b46', { y: ROW.word.y, z: ROW.word.z, most: 0.5, widest: 3.3, side: '#15151c' }),
  caption('captionTitle', 'Baa Baa Black Sheep', 0, ROW.caption.y, ROW.caption.z, 0.26),
  hindiCard('hindiTitle', 'बा बा काली भेड़', 0, ROW.hindi.y, ROW.hindi.z),
];
objects.push(...title);

// The whole rhyme, a card a line, for saying it together.
const verse = [
  'Baa, baa, black sheep, have you any wool?',
  'Yes sir, yes sir, three bags full!',
  'One for the master, one for the dame,',
  'And one for the little boy who lives down the lane.',
].map((text, i) => caption(`captionVerse${i + 1}`, text, 0, 3.0 - i * 0.34, -4.7, 0.21));
objects.push(...verse);

const bye = [
  ...keyWord(font, 'wordBye', 'BYE BYE', '#3b3b46', { y: ROW.word.y, z: ROW.word.z, most: 0.5, widest: 3.2, side: '#15151c' }),
  hindiCard('hindiBye', 'टाटा', 0, ROW.caption.y, ROW.caption.z),
];
objects.push(...bye);

for (const s of STEPS) {
  const shown = [...people];
  const sheep = blackSheep(`sheep${s.key}`, s.sheep, s.calls);
  objects.push(sheep);
  shown.push(sheep);

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.bye) shown.push(...bye);

  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { y: ROW.word.y, z: ROW.word.z, side: s.side, most: 0.5, widest: 3.3 }),
      caption(`caption${s.key}`, s.line, 0, ROW.caption.y, ROW.caption.z, s.line.length > 40 ? 0.19 : 0.24),
      hindiCard(`hindi${s.key}`, s.hindi, 0, ROW.hindi.y, ROW.hindi.z),
    ];
    objects.push(...named);
    shown.push(...named);
  }

  step(s.say, rhymeLength(s.say.en, s.together ? 2500 : s.key === 'Boy' ? 2600 : 1200), { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Baa Baa Black Sheep", a line a step, at the dry-stone wall of a sheep pen in a hill village. ' +
    'The black sheep walks up to the wall and baas (SHEEP); three bags of wool pop up beside it (THREE BAGS); one is lifted over the wall to the master (MASTER), one to the dame (DAME), ' +
    'and one all the way down the lane to the little boy, who holds out his hands for it (LITTLE BOY); then the whole rhyme together, and bye-bye. Each line: key word in solid letters, the line on a caption card, the word in Hindi. ' +
    'The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia. ' +
    'Words and layout come from tools/build/rhymebaabaa.js (the rhyme pattern is described there and in tools/lib/rhyme.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};

const stageFile = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);
await fs.writeFile(stageFile, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile)}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
