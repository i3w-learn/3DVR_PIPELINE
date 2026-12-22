#!/usr/bin/env node
/**
 * Lay out the Hindi poem "हाथी राजा कहाँ चले" in a small town street, and
 * write its place.
 *
 *   node tools/build/kavitahathi.js
 *     writes app/stages/hathigali.json and app/lessons/hin-nur-kavita-hathi.json
 *
 * The rhyme pattern (tools/lib/rhyme.js): greeting, one line of the poem a
 * step, the key word in solid letters (in English: the 3D letters have no
 * Hindi vowel signs), the line on a caption card, the word in Hindi on a
 * small card; then the whole poem together. Said in Hindi in every language;
 * the English, Marathi and Odia clips add the meaning.
 *
 * The place (app/stages/hathigali.json): a town street on a sunny morning. A
 * road crosses in front of the child; shops and houses line it; on the right,
 * a girl stands at her door with a rangoli in front of it, a low table with a
 * plate of halwa and puris, and a plastic chair. The words hang a little to
 * the left, so the elephant is never behind them when it matters.
 *
 * What happens: King Elephant, in his red cloth and gold howdah (`jhool`,
 * app/src/builders/kavita.js), walks in along the road (KING) and stops,
 * swaying his head and trunk from side to side (TRUNK). The girl (`hathilife`)
 * calls him over (HOME); he comes and eats the puris one by one (HALWA PURI);
 * she shows him the chair; he backs up and sits on it (CHAIR); the chair
 * wobbles and creaks, and up he gets in a hurry (CREAK). Gentle and funny:
 * nothing breaks, nobody is hurt.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-nur-kavita-hathi';
const STAGE = 'hathigali';

const LINE = {
  one: { hi: 'हाथी राजा कहाँ चले?', roman: 'Haathi raja kahaan chale?', means: 'King Elephant, where are you going?' },
  two: { hi: 'सूँड हिला कर कहाँ चले?', roman: 'Soond hila kar kahaan chale?', means: 'Swinging your trunk, where are you going?' },
  three: { hi: 'मेरे घर भी आओ ना,', roman: 'Mere ghar bhi aao na', means: 'please come to my house too,' },
  four: { hi: 'हलवा-पूरी खाओ ना।', roman: 'Halwa poori khaao na', means: 'please have some halwa and puri.' },
  five: { hi: 'आओ बैठो कुर्सी पर,', roman: 'Aao baitho kursi par', means: 'come, sit on the chair,' },
  six: { hi: 'कुर्सी बोली चर-चर-चर!', roman: 'Kursi boli char char char!', means: 'and the chair went creak, creak, creak!' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[?!]$/, '')} — ${l.means}` });

/** The road, and the girl's side of it. */
const ROAD_Z = -7.6;
/** Everything on the girl's side is this far left of where it was first laid out, so she and the table are well inside the view and not at its right edge. */
const DX = -0.8;
const GIRL = { x: 3.5 + DX, z: -3.7, facing: -105 };
const TABLE = { x: 2.55 + DX, z: -3.9 };
const CHAIR = { x: -0.2 + DX, z: -5.25 };
/** The words: a little to the left, in front, high enough to clear the elephant's howdah as he walks past; the far side of the street is left open behind them, so they stand against the sky. */
const ROW = { x: -2.0, word: { y: 2.86, z: -4.6 }, caption: { y: 2.32, z: -4.5 }, hindi: { y: 1.9, z: -4.45 } };

/* -------------------------------------------------------- the elephant -- */

const SIZE = 0.72;
/** King Elephant doing one step's part. `path`: [t, x, z, more]; `play`: [t, move]. */
function elephant(key, path, play = [[0, 'walk']], more = {}) {
  const [, x, z] = path[0];
  return {
    id: `hathi${key}`, model: 'realelephant', contact: false,
    position: at(x, 0, z), scale: `${SIZE} ${SIZE} ${SIZE}`,
    sound: 'elephant.mp3',
    perform: {
      moves: { walk: { clip: 'Loco_WalkSlow', speed: 1 }, stand: { clip: 'Stand_01', speed: 1 } },
      play: play.map(([t, move, fade]) => ({ t, move, fade: fade ?? 0.6 })),
      nose: 0,
      path: path.map(([t, px, pz, m]) => ({ t, at: [px, m?.y ?? 0, pz], ...(m ?? {}), ...(m?.y !== undefined ? { y: undefined } : {}) })),
      ...more,
    },
  };
}
/** Its festive dress, on the elephant of that step. */
const dress = (key) => ({ id: `jhool${key}`, build: 'jhool', contact: false, position: '0 0 0', params: { on: `hathi${key}` } });

/** Where he stands to eat, facing the table; and on the chair. */
const EAT = { x: 1.35 + DX, z: -5.35, yaw: 55 };
const SEAT = { x: 1.3 + DX, z: -5.4 };

const STEPS = [
  {
    key: 'Hello', title: true, act: 'hello', look: [-6, ROAD_Z],
    say: { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: हाथी राजा कहाँ चले।', en: 'Hello kids! Let\'s say a Hindi poem: Haathi raja kahaan chale — King Elephant, where are you going?' },
    // He is already in sight down the road when the lesson opens, and walks nearer through the greeting.
    hathi: elephant('Hello', [[0, -11.5, ROAD_Z], [11, -6, ROAD_Z, { yaw: 90 }], [16, -6, ROAD_Z, { yaw: 90 }]]),
  },
  {
    key: 'King', word: 'KING', hindi: 'हाथी राजा', ink: '#ffd23f', side: '#b88a00', line: LINE.one, act: 'look', look: [-2, ROAD_Z],
    hathi: elephant('King', [[0, -6, ROAD_Z, { yaw: 90 }], [7.5, -1.2, ROAD_Z, { yaw: 90, stop: true }], [12, -1.2, ROAD_Z, { yaw: 90, stop: true }]], [[0, 'walk'], [7.3, 'stand']], { calls: 7.8 }),
  },
  {
    key: 'Trunk', word: 'TRUNK', hindi: 'सूँड', ink: '#c9b8a0', side: '#6f5a40', line: LINE.two, act: 'clap', look: [-0.2, ROAD_Z],
    // He stands and swings his head and trunk from side to side.
    hathi: elephant('Trunk', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => [i * 1.1, -1.2, ROAD_Z, { yaw: 90 + (i % 2 ? 18 : -18) * (i ? 1 : 0), stop: true, roll: i % 2 ? 3 : -3 }]), [[0, 'stand']]),
  },
  {
    key: 'Home', word: 'HOME', hindi: 'घर', ink: '#ff9e80', side: '#c4502e', line: LINE.three, act: 'usher', look: [EAT.x, EAT.z],
    // The girl calls; he turns off the road and comes to her door.
    hathi: elephant('Home', [[0, -1.2, ROAD_Z, { yaw: 90, stop: true }], [1.2, -1.2, ROAD_Z, { yaw: 90, stop: true }], [4.5, 0.1 + DX, -6.9], [7.5, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true }], [12, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true }]],
      [[0, 'stand'], [1.1, 'walk'], [7.3, 'stand']]),
  },
  {
    key: 'Halwa', word: 'HALWA PURI', hindi: 'हलवा-पूरी', ink: '#ffb347', side: '#b8661a', line: LINE.four, act: 'offer', look: [EAT.x + 1, EAT.z + 1],
    eat: 2.2,
    hathi: elephant('Halwa', [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i * 1.3, EAT.x, EAT.z, { yaw: EAT.yaw + (i % 2 ? 5 : -5), pitch: i % 2 ? 4 : 0, stop: true }]), [[0, 'stand']]),
  },
  {
    key: 'Chair', word: 'CHAIR', hindi: 'कुर्सी', ink: '#7fd0ff', side: '#2a6f9a', line: LINE.five, act: 'chair', look: [SEAT.x, SEAT.z],
    // He backs up over the chair and lets himself down on it, nose up.
    hathi: elephant('Chair', [
      [0, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true }], [0.8, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true }],
      [3.2, 2.5 + DX, -6.0, { yaw: 90, stop: true }], [5.4, SEAT.x, SEAT.z, { yaw: 90, stop: true }],
      [6.6, SEAT.x, SEAT.z, { yaw: 90, pitch: -9, y: -0.2, stop: true }], [12, SEAT.x, SEAT.z, { yaw: 90, pitch: -9, y: -0.2, stop: true }],
    ], [[0, 'stand'], [0.8, 'walk'], [5.3, 'stand']]),
    chair: 'still',
  },
  {
    key: 'Creak', word: 'CREAK', hindi: 'चर चर चर', ink: '#ff8a7a', side: '#b23a2a', line: LINE.six, act: 'laugh', look: [CHAIR.x, CHAIR.z],
    // The chair wobbles and creaks under him; up he jumps in a hurry and trots off a step.
    hathi: elephant('Creak', [
      [0, SEAT.x, SEAT.z, { yaw: 90, pitch: -9, y: -0.2, stop: true }], [0.5, SEAT.x, SEAT.z, { yaw: 90, pitch: -7, y: -0.22, stop: true }],
      [1.0, SEAT.x, SEAT.z, { yaw: 90, pitch: -10, y: -0.18, stop: true }], [1.5, SEAT.x, SEAT.z, { yaw: 90, pitch: -7, y: -0.24, stop: true }],
      [2.0, SEAT.x, SEAT.z, { yaw: 90, pitch: -10, y: -0.2, stop: true, arc: 0.35 }], [2.8, SEAT.x + 0.9, SEAT.z - 0.4, { yaw: 95, stop: true }],
      [5, SEAT.x + 0.9, SEAT.z - 0.4, { yaw: 95, stop: true }], [6, SEAT.x + 0.9, SEAT.z - 0.4, { yaw: 120, stop: true }], [12, SEAT.x + 0.9, SEAT.z - 0.4, { yaw: 120, stop: true }],
    ], [[0, 'stand'], [2.6, 'walk', 0.2], [3.4, 'stand']], { calls: 2.3 }),
    chair: 'creak',
  },
  {
    key: 'Together', together: true, act: 'clap', look: [SEAT.x + 0.9, SEAT.z],
    say: {
      hi: 'अब सब मिलकर बोलो! हाथी राजा कहाँ चले? सूँड हिला कर कहाँ चले? मेरे घर भी आओ ना, हलवा-पूरी खाओ ना। आओ बैठो कुर्सी पर, कुर्सी बोली चर-चर-चर!',
      en: 'Now let\'s say it all together! Haathi raja kahaan chale? Soond hila kar kahaan chale? Mere ghar bhi aao na, halwa poori khaao na. Aao baitho kursi par, kursi boli char char char!',
    },
    hathi: elephant('Together', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => [i * 1.4, SEAT.x + 0.9, SEAT.z - 0.4, { yaw: 120 + (i % 2 ? 14 : -14), stop: true }]), [[0, 'stand']]),
  },
  {
    key: 'Bye', word: 'BYE', hindi: 'टाटा', ink: '#ffd23f', side: '#b88a00', captionText: 'टाटा, हाथी राजा!', act: 'wave', look: [-3, ROAD_Z],
    say: { hi: 'शाबाश बच्चो! टाटा, हाथी राजा!', en: 'Well done, kids! Bye-bye, King Elephant!' },
    hathi: elephant('Bye', [[0, SEAT.x + 0.9, SEAT.z - 0.4, { yaw: 120, stop: true }], [3, 0.5, ROAD_Z + 0.2], [6, -2.5, ROAD_Z, { yaw: -90 }], [11, -9, ROAD_Z, { yaw: -90 }]], [[0, 'walk']], { calls: 0.6 }),
  },
];

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'A street in a small town (गली) on a sunny morning, for the poem "हाथी राजा कहाँ चले". The child stands on the paved side of the street; a road crosses in front of them; ' +
    'shops and houses line it on the far side; on the right, the girl\'s house with a rangoli at its front, a low table with halwa and puris, and a plastic chair; on the left, a grocery shop. ' +
    'A yard wall and flats behind the child close the street. No grass. The sun is low on the child\'s left, so the elephant and the girl throw long clear shadows across the paving. ' +
    'WRITTEN BY tools/build/kavitahathi.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: { position: '-11.8 11.7 7', color: '#fff3e0', intensity: 2.25, _comment: 'Low and to the child\'s left, a little behind: long dark shadows to the right and away.' },
  light: { sky: '#e2e9ee', ground: '#a69c8c', intensity: 0.22 },
  fog: { color: '#d6dfe4', near: 34, far: 115 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0 0 -5', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props: [
    { build: 'path', position: '0 0 -3', contact: false, castShadow: false, params: { length: 40, width: 34, kerb: 0, surface: 'plaster', tint: '#d6cdbd', repeat: 28 } },
    { build: 'path', position: `0 0.012 ${ROAD_Z}`, rotation: '0 90 0', contact: false, castShadow: false, params: { length: 44, width: 4.4, kerb: 0.1, surface: 'asphalt', repeat: 10, lane: true } },
    // The far side of the street.
    { model: 'realshophouse', position: `-10 0 ${ROAD_Z - 7}`, rotation: '0 0 0', contact: false },
    // The old house stands well back, across an open yard behind a low wall: a house right on the road here stood behind the words, and they could not be read against it.
    { model: 'realoldhouse', position: `-2.5 0 ${ROAD_Z - 19}`, rotation: '0 0 0', contact: false },
    { model: 'realyardwall', position: `-4.9 0 ${ROAD_Z - 4}`, rotation: '0 0 0', contact: false },
    { model: 'realyardwall', position: `1.36 0 ${ROAD_Z - 4}`, rotation: '0 0 0', contact: false },
    { model: 'realbrickshop', position: `8 0 ${ROAD_Z - 7}`, rotation: '0 0 0', contact: false },
    { model: 'realverandahouse', position: `17 0 ${ROAD_Z - 6.5}`, rotation: '0 0 0', contact: false },
    // The girl's house on the right, and the grocery on the left.
    { model: 'realverandahouse', position: '8.6 0 -3.4', rotation: '0 -90 0', scale: '1.1 1.1 1.1', contact: false },
    { model: 'realrangoli', position: `${GIRL.x - 0.2} 0.01 ${GIRL.z + 0.3}`, rotation: '0 0 0', scale: '1.6 1 1.6', contact: false, castShadow: false },
    { model: 'realgamla', position: `${GIRL.x + 0.7} 0 ${GIRL.z - 1.2}`, contact: false },
    { model: 'realgamla', position: `${GIRL.x + 1.3} 0 ${GIRL.z - 2.3}`, contact: false },
    { model: 'realchowki', position: `${TABLE.x} 0 ${TABLE.z}`, rotation: '0 70 0', contact: false },
    { model: 'realkiranashop', position: '-9.6 0 -3.2', rotation: '0 90 0', contact: false },
    { model: 'realroadlight', position: `4.8 0 ${ROAD_Z + 2.6}`, rotation: '0 -90 0', contact: false },
    { model: 'realneem', position: `4.2 0 ${ROAD_Z - 9}`, rotation: '0 30 0', scale: '0.7 0.7 0.7', contact: false, castShadow: false },
    { model: 'realbicycle', position: '-4.6 0 -3.6', rotation: '0 15 0', contact: false },
    { model: 'realyardwall', position: '-6.26 0 7', rotation: '0 180 0', contact: false },
    { model: 'realyardwall', position: '0 0 7', rotation: '0 180 0', contact: false },
    { model: 'realyardwall', position: '6.26 0 7', rotation: '0 180 0', contact: false },
    { model: 'realflatsfive', position: '-4 0 22', rotation: '0 180 0', castShadow: false, contact: false },
    { model: 'realflatsfive', position: '30 0 -46', rotation: '0 -25 0', castShadow: false, contact: false },
    { model: 'realflatsfive', position: '24 0 -20', rotation: '0 -60 0', castShadow: false, contact: false },
    { model: 'realflatsfive', position: '-30 0 -3', rotation: '0 82 0', castShadow: false, contact: false },
  ],
};

const BUDGET = {
  distinctProps: 14,
  triangles: 220000,
  drawCalls: 140,
  why:
    'A town street is many buildings (most under 2,000 triangles), a grocery, a lamp post, a neem, a bicycle, pots and a rangoli. The elephant is 4,800 triangles and only one is shown a step, ' +
    'but each step has its own and the checker adds all nine at once and doubles them for shadows; the girl is one real child; the dress, the howdah, the plate are drawn in code.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

const girl = {
  id: 'girlAtDoor', build: 'hathilife', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), looks: STEPS.map((s) => s.look.join(' ')).join('; '), facing: GIRL.facing },
  position: at(GIRL.x, 0, GIRL.z),
};
objects.push(girl);

const title = [
  ...keyWord(font, 'wordTitle', 'ELEPHANT', '#ffb347', { x: ROW.x, y: ROW.word.y, z: ROW.word.z, side: '#a3561a', widest: 3.2 }),
  caption('captionTitle', 'हाथी राजा कहाँ चले', ROW.x, ROW.caption.y, ROW.caption.z, 0.34),
  hindiCard('hindiTitle', 'हाथी', ROW.x, ROW.hindi.y, ROW.hindi.z),
];
objects.push(...title);

const verse = [[LINE.one, LINE.two], [LINE.three, LINE.four], [LINE.five, LINE.six]].map(([a, b], i) =>
  caption(`captionVerse${i + 1}`, `${a.hi} ${b.hi}`, ROW.x, 2.9 - i * 0.38, -4.5, 0.27));
objects.push(...verse);

for (const s of STEPS) {
  const shown = [girl, s.hathi, dress(s.key)];
  objects.push(s.hathi, shown[2]);

  // The plate of halwa and puris on the table: the elephant eats the puris on HALWA PURI, and after that the plate is empty.
  const eaten = STEPS.indexOf(s) > STEPS.findIndex((x) => x.eat);
  const plate = {
    id: `plate${s.key}`, build: 'snackplate', contact: false,
    position: at(TABLE.x, 0.45, TABLE.z),
    params: { kind: 'halwapuri', eatFrom: s.eat ?? (eaten ? 0 : -1), eatEvery: s.eat ? 1.1 : 0.001, steam: !eaten },
  };
  objects.push(plate);
  shown.push(plate);

  // The chair: still, or wobbling and creaking under him.
  const chair = { id: `chair${s.key}`, model: 'realplasticchair', contact: false, position: at(CHAIR.x, 0, CHAIR.z), rotation: '0 90 0', scale: '1.3 1.3 1.3' };
  if (s.chair === 'creak') {
    chair.perform = { path: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ({ t: i * 0.22, at: [CHAIR.x, 0, CHAIR.z], yaw: 90, roll: i < 9 ? (i % 2 ? 6 : -6) : 0, pitch: i < 9 ? (i % 2 ? -3 : 3) : 0, stop: true })) };
  }
  objects.push(chair);
  shown.push(chair);

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { x: ROW.x, y: ROW.word.y, z: ROW.word.z, side: s.side, widest: 3 }),
      caption(`caption${s.key}`, s.captionText ?? s.line.hi, ROW.x, ROW.caption.y, ROW.caption.z, 0.32),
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
    'The Hindi poem "हाथी राजा कहाँ चले", a line a step, in a small town street. King Elephant in a red cloth and gold howdah walks in along the road (KING), stands swinging his head and trunk (TRUNK), ' +
    'comes when the girl at her door calls him (HOME), eats her puris one by one (HALWA PURI), backs up and sits on her plastic chair (CHAIR), and jumps up when it wobbles and creaks (CREAK); together; bye. ' +
    'Key words are in English in the solid letters (the 3D letters have no Hindi vowel signs), in Hindi on the cards. Said in Hindi in every language, with the meaning in English, Marathi and Odia. ' +
    'Words and layout come from tools/build/kavitahathi.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; app/stages/${STAGE}.json`);
